import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';
import type { BarcodeScanningResult } from 'expo-camera';
import * as Crypto from 'expo-crypto';
import * as Haptics from 'expo-haptics';
import { useCollection } from '../context/CollectionContext';
import { usePressing } from '../context/PressingContext';
import { useRedError } from '../context/RedErrorContext';
import { useSettings } from '../context/SettingsContext';
import { useTrackerCheck } from '../context/TrackerCheckContext';
import { albumFromRelease } from '../services/album';
import { parseBarcode, releaseBarcode } from '../services/barcode';
import { searchByBarcode, searchByText, fetchReleaseDetail, fetchReleaseImages, discogsErrorMessage } from '../services/discogs';
import {
  getTrackerStatus,
  apiKeyFor,
  configuredTrackers,
  STATUS_FIELD,
  TRACKERS,
  TRACKER_IDS,
  TrackerAuthError,
  type TrackerId,
} from '../services/gazelle';
import { albumListId, findList, listNameError } from '../services/lists';
import { searchImage, sortByPopularity } from '../services/pressings';
import { rowStatus, trackerState } from '../services/status';
import type { Album, AlbumList, DiscogsSearchResult, DiscogsReleaseDetail, TrackerStatus } from '../types';
import { useNotice, type Notice } from './useNotice';

type ScanState = 'idle' | 'looking_up' | 'disambiguate' | 'result' | 'error';
type TrackerCheck = { status?: TrackerStatus; loading: boolean };

const SCAN_COOLDOWN = 3000;
const ERROR_PAUSE = 2000;
const FROG_BARCODE = '682110000004';
const UNREACHABLE = "Couldn't reach Discogs.";

const ios = Platform.OS === 'ios';

/** Everything from reading a barcode to adding the release. focused is whether the scan tab is open. */
export function useScan(focused: boolean) {
  const { addAlbum, updateAlbum, findBarcode, lists, lastListId, createList } = useCollection();
  const { settings, setFrogMode, isLoading: settingsLoading } = useSettings();
  const { reportTrackerError } = useRedError();
  const { open, update, close } = usePressing();
  const { notice, notify, clear } = useNotice();
  const [state, setState] = useState<ScanState>('idle');
  const [barcode, setBarcode] = useState<string | null>(null);
  const [result, setResult] = useState<DiscogsSearchResult | null>(null);
  const [releaseDetail, setReleaseDetail] = useState<DiscogsReleaseDetail | null>(null);
  const [pressingConfirmed, setPressingConfirmed] = useState(true);
  const [trackerChecks, setTrackerChecks] = useState<Partial<Record<TrackerId, TrackerCheck>>>({});
  const [targetId, setTargetId] = useState<string | null>(null);
  const [lastAdded, setLastAdded] = useState<Album | null>(null);
  const [torch, setTorch] = useState(false);
  const [manual, setManual] = useState(false);
  const [picking, setPicking] = useState(false);
  const [stack, setStack] = useState<Album[] | null>(null);  // The releases of a stack scan, null when it's off
  const stackRef = useRef(stack);
  stackRef.current = stack;
  const check = useTrackerCheck();
  const scanLockRef = useRef(false);
  const releaseTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const scannedBarcodeRef = useRef('');
  // Set while a release is looked up by text, where the barcode comes from Discogs
  const typedRef = useRef(false);
  const cooldownRef = useRef({ barcode: '', until: 0 });
  const trackerLookupRef = useRef<{ releaseId: number; promises: Partial<Record<TrackerId, Promise<TrackerStatus>>> } | null>(null);
  const rejectedKeys = useRef(new Set<string>());
  const noticeRef = useRef<Notice | null>(notice);
  noticeRef.current = notice;

  const hasToken = !!settings.discogsToken;
  const lastList = findList(lists, lastListId);
  const targetList = findList(lists, targetId ?? lastListId);

  // The pressing picker covers the tabs, so the tab loses focus until the picker is gone
  const active = focused || picking;
  const focusedRef = useRef(focused);
  focusedRef.current = focused;
  useEffect(() => {
    if (focused) setPicking(false);
  }, [focused]);

  // Leaving the tab turns the torch off
  useEffect(() => {
    if (!active) setTorch(false);
  }, [active]);

  // A stack is added without asking the trackers, so they are asked once it's done
  const endStack = useCallback(() => {
    const added = stackRef.current;
    setStack(null);
    if (added?.length && configuredTrackers(settingsRef.current).length > 0) check.lookup(added, notify);
  }, [check.lookup, notify]);

  useEffect(() => {
    if (!active && stackRef.current) endStack();
  }, [active, endStack]);

  // Read through a ref so saving a key doesn't start a lookup for the open result
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  // Check each tracker with a key, in parallel, when release detail is available
  useEffect(() => {
    const trackers = configuredTrackers(settingsRef.current);
    if (!releaseDetail || trackers.length === 0) {
      trackerLookupRef.current = null;
      setTrackerChecks({});
      return;
    }
    let cancelled = false;
    const setCheck = (tracker: TrackerId, check: TrackerCheck) => {
      if (!cancelled) setTrackerChecks((prev) => ({ ...prev, [tracker]: check }));
    };
    const promises: Partial<Record<TrackerId, Promise<TrackerStatus>>> = {};
    setTrackerChecks({});
    for (const tracker of trackers) {
      setCheck(tracker, { loading: true });
      const apiKey = apiKeyFor(settingsRef.current, tracker);
      const lookup = getTrackerStatus(tracker, releaseDetail, apiKey);
      promises[tracker] = lookup;
      lookup
        .then((status) => setCheck(tracker, { status, loading: false }))
        .catch((err) => {
          setCheck(tracker, { loading: false });
          if (cancelled) return;
          reportTrackerError(err, { quiet: true });
          if (err instanceof TrackerAuthError && !rejectedKeys.current.has(apiKey)) {
            rejectedKeys.current.add(apiKey);
            const { name } = TRACKERS[tracker];
            const reason = err.banned ? 'banned this IP address' : `${tracker === 'red' ? 'key' : 'token'} rejected`;
            notify(`${name} ${reason}`, { error: true, tracker });
          }
        });
    }
    trackerLookupRef.current = { releaseId: releaseDetail.id, promises };
    return () => { cancelled = true; };
  }, [releaseDetail]);

  // Unlock scanning, ignoring the last barcode until it has left the frame
  const releaseScan = useCallback(() => {
    clearTimeout(releaseTimer.current);
    cooldownRef.current = { barcode: scannedBarcodeRef.current, until: Date.now() + SCAN_COOLDOWN };
    scanLockRef.current = false;
    setBarcode(null);
    setState('idle');
  }, []);

  const showResult = useCallback((hit: DiscogsSearchResult, detail: DiscogsReleaseDetail, confirmed: boolean) => {
    if (typedRef.current) {
      scannedBarcodeRef.current = releaseBarcode(detail.identifiers);
      detail.barcode = scannedBarcodeRef.current;
    }
    setResult(hit);
    setReleaseDetail(detail);
    setPressingConfirmed(confirmed);
    setTargetId(null);
    setState('result');
  }, []);

  const openPicker = useCallback((releases: DiscogsSearchResult[]) => {
    let candidates = releases;
    let coverMap = new Map<number, string>();
    let unavailableId: number | null = null;
    let selecting = false;

    const select = async (selected: DiscogsSearchResult, cached: DiscogsReleaseDetail | undefined, confirmed: boolean) => {
      let detail: DiscogsReleaseDetail | null;
      selecting = true;
      update(id, { loading: true });
      try {
        detail = cached ?? await fetchReleaseDetail(selected.id, settingsRef.current.discogsToken || undefined);
      } catch (err) {
        update(id, { error: discogsErrorMessage(err, UNREACHABLE), errorRemovable: false });
        return;
      } finally {
        selecting = false;
        update(id, { loading: false });
      }
      if (!detail) {
        unavailableId = selected.id;
        update(id, { error: 'Release details unavailable', errorRemovable: true });
        return;
      }
      // The picker keeps its copy, so set the barcode on a new object
      showResult(selected, { ...detail, barcode: scannedBarcodeRef.current }, confirmed);
      close(id);
    };

    // The lookup can finish after a switch to another tab, where the camera stays off
    setPicking(focusedRef.current);
    setState('disambiguate');
    const id = open({
      candidates,
      coverMap,
      loading: false,
      error: null,
      errorRemovable: false,
      onSelect: (selected, cached) => select(selected, cached, true),
      // "Not sure" passes the top match, which is saved as unconfirmed
      onUnsure: (selected, cached) => select(selected, cached, false),
      onErrorDismiss: () => {
        candidates = candidates.filter((c) => c.id !== unavailableId);
        update(id, { candidates, error: null, errorRemovable: false });
      },
      onDismiss: () => {
        if (selecting) return;
        close(id);
        releaseScan();
      },
    });

    // Fetch one cover per unique title in background, for titles the search has no image for
    const titlesWithImage = new Set(releases.filter((r) => searchImage(r)).map((r) => r.title));
    const titleToFirst = new Map<string, number>();
    for (const r of releases) {
      if (!titlesWithImage.has(r.title) && !titleToFirst.has(r.title)) titleToFirst.set(r.title, r.id);
    }
    for (const [releaseTitle, releaseId] of titleToFirst) {
      fetchReleaseImages(releaseId, settingsRef.current.discogsToken || undefined)
        .then(({ coverImage }) => {
          if (!coverImage) return;
          coverMap = new Map(coverMap);
          for (const r of releases) if (r.title === releaseTitle) coverMap.set(r.id, coverImage);
          update(id, { coverMap });
        })
        .catch(() => {});
    }
  }, [open, update, close, showResult, releaseScan]);

  const lookupBarcode = useCallback(
    async (data: string, { skipDuplicateCheck = false, typed = false } = {}) => {
      if (scanLockRef.current) return;
      scanLockRef.current = true;
      typedRef.current = typed;
      scannedBarcodeRef.current = typed ? '' : data;
      // Its action was for the barcode before this one
      if (noticeRef.current?.action) clear();

      if (data === FROG_BARCODE) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setFrogMode(true);
        notify('Ribbit! Frog mode activated!');
        releaseScan();
        return;
      }

      const existing = typed ? undefined : findBarcode(data);
      if (!skipDuplicateCheck && existing) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        notify(`Already in ${findList(lists, albumListId(existing)).name}`, {
          action: {
            label: ios ? 'Look Up Anyway' : 'Look up anyway',
            onPress: () => lookupBarcode(data, { skipDuplicateCheck: true }),
          },
        });
        releaseScan();
        return;
      }

      // The screen already says that the token is missing
      if (!hasToken) {
        releaseScan();
        return;
      }

      const fail = (text: string, action?: Notice['action']) => {
        setState('error');
        notify(text, { error: true, action });
        releaseTimer.current = setTimeout(releaseScan, ERROR_PAUSE);
      };

      setBarcode(typed ? null : data);
      setState('looking_up');

      try {
        const token = settings.discogsToken;
        const results = typed ? await searchByText(data, token) : await searchByBarcode(data, token);
        const releases = results.filter((r) => r.type === 'release');

        if (releases.length === 0) {
          fail(typed ? 'No results on Discogs' : 'No results for this barcode');
          return;
        }

        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

        if (stackRef.current && !typed) {
          // Nobody is asked in a stack, so the most common pressing is saved as a guess
          const hit = sortByPopularity(releases)[0]!;
          const detail = await fetchReleaseDetail(hit.id, token);
          if (!detail) {
            fail('Release details unavailable');
            return;
          }
          const album: Album = { ...albumFromRelease(hit, detail), id: Crypto.randomUUID(), barcode: data, addedAt: Date.now() };
          if (releases.length > 1) album.pressingConfirmed = false;
          addAlbum(album, lastList.id);
          setLastAdded(album);
          setStack((added) => added && [...added, album]);
          const added = `Added ${album.title}${releases.length > 1 ? ', pressing not confirmed' : ''}`;
          if (ios) AccessibilityInfo.announceForAccessibility(added);
          else notify(added);
          releaseScan();
          return;
        }

        if (releases.length > 1) {
          openPicker(releases);
          return;
        }

        const hit = releases[0]!;
        const detail = await fetchReleaseDetail(hit.id, token);
        if (!detail) {
          fail('Release details unavailable');
          return;
        }
        detail.barcode = data;
        showResult(hit, detail, true);
      } catch (err) {
        const text = discogsErrorMessage(err, UNREACHABLE);
        fail(text, text !== UNREACHABLE ? undefined : {
          label: ios ? 'Try Again' : 'Try again',
          onPress: () => {
            releaseScan();
            lookupBarcode(data, { skipDuplicateCheck, typed });
          },
        });
      }
    },
    [findBarcode, lists, lastList.id, addAlbum, settings.discogsToken, hasToken, setFrogMode, notify, clear, openPicker, showResult, releaseScan],
  );

  const onScanned = useCallback(
    ({ data }: BarcodeScanningResult) => {
      const cooldown = cooldownRef.current;
      if (data === cooldown.barcode && Date.now() < cooldown.until) {
        cooldown.until = Date.now() + SCAN_COOLDOWN;
        return;
      }
      lookupBarcode(data);
    },
    [lookupBarcode],
  );

  // The release as it will be saved
  const preview = useMemo(
    () => (result ? albumFromRelease(result, releaseDetail) : null),
    [result, releaseDetail],
  );

  const status = useMemo(() => {
    if (!preview) return null;
    const trackers = TRACKER_IDS.filter((tracker) => trackerChecks[tracker]);
    return rowStatus(
      trackers.map((tracker) => [tracker, trackerState(trackerChecks[tracker]!.status, trackerChecks[tracker]!.loading)]),
      trackers.flatMap((tracker) => trackerChecks[tracker]!.status?.requests ?? []),
    );
  }, [preview, trackerChecks]);

  const dismiss = () => {
    setResult(null);
    setReleaseDetail(null);
    releaseScan();
  };

  const add = () => {
    if (!preview) return;
    const album: Album = {
      ...preview,
      id: Crypto.randomUUID(),
      barcode: scannedBarcodeRef.current,
      addedAt: Date.now(),
    };
    for (const tracker of TRACKER_IDS) {
      const checked = trackerChecks[tracker]?.status;
      if (checked) album[STATUS_FIELD[tracker]] = checked;
    }
    if (!pressingConfirmed) album.pressingConfirmed = false;
    addAlbum(album, targetList.id);
    // Trackers still being checked save their result to the album once it arrives
    const lookup = trackerLookupRef.current;
    if (lookup && lookup.releaseId === releaseDetail?.id) {
      for (const tracker of TRACKER_IDS) {
        const promise = lookup.promises[tracker];
        if (!promise || trackerChecks[tracker]?.status) continue;
        promise
          .then((checked) => updateAlbum(album.id, { [STATUS_FIELD[tracker]]: checked }))
          .catch(() => {});
      }
    }
    setLastAdded(album);
    dismiss();
    // On iOS the release shows up below the camera
    const added = `Added ${album.title} to ${targetList.name}`;
    if (ios) AccessibilityInfo.announceForAccessibility(added);
    else notify(added);
  };

  const addList = (name: string): AlbumList | string => listNameError(name, lists) ?? createList(name);

  return {
    state,
    barcode,
    preview,
    status,
    targetList,
    setTargetList: setTargetId,
    lists,
    addList,
    lastAdded,
    lastList,
    torch,
    setTorch,
    manual,
    setManual,
    stack: stack && stack.length,
    toggleStack: () => (stack ? endStack() : setStack([])),
    hasToken,
    settingsLoaded: !settingsLoading,
    notice,
    clearNotice: clear,
    onScanned,
    // Typed input is a barcode, or anything else Discogs can search for
    lookup: (text: string) => {
      const code = parseBarcode(text);
      lookupBarcode(code ?? text.trim(), { typed: !code });
    },
    add,
    dismiss,
    active,
  };
}
