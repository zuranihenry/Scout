import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { useCollection } from './CollectionContext';
import { useRedError } from './RedErrorContext';
import { useSettings } from './SettingsContext';
import {
  getTrackerStatus,
  apiKeyFor,
  configuredTrackers,
  trackerNames,
  STATUS_FIELD,
  TrackerUnavailableError,
  type TrackerId,
} from '../services/gazelle';
import { fetchReleaseDetail, discogsErrorMessage, DiscogsError } from '../services/discogs';
import { carrierQty } from '../services/format';
import type { Notify } from '../hooks/useNotice';
import type { Album } from '../types';

export interface TrackerCheckValue {
  refreshing: boolean;
  lookupLoading: boolean;
  checkingIds: Set<string>;
  checkingTrackers: TrackerId[];
  busy: React.RefObject<boolean>;
  refresh: (albums: Album[], notify: Notify) => Promise<void>;
  lookup: (albums: Album[], notify: Notify) => Promise<void>;
}

const TrackerCheckContext = createContext<TrackerCheckValue | null>(null);

export function TrackerCheckProvider({ children }: { children: React.ReactNode }) {
  const { albums, updateAlbum } = useCollection();
  const { settings } = useSettings();
  const { reportTrackerError } = useRedError();
  const [running, setRunning] = useState<'refresh' | 'lookup' | null>(null);
  const [checkingIds, setCheckingIds] = useState<Set<string>>(new Set());
  const [checkingTrackers, setCheckingTrackers] = useState<TrackerId[]>([]);
  const busy = useRef(false);
  const lastRun = useRef<Promise<void>>(Promise.resolve());
  // A retry can come long after its run, so it needs the current albums and keys
  const latest = useRef({ albums, settings });
  latest.current = { albums, settings };

  // Fetches each release from Discogs once, then checks it on every tracker given.
  // A tracker that fails stops being checked, while the others carry on.
  const check = useCallback(async (
    albumsToCheck: Album[],
    trackers: TrackerId[],
    notify: Notify,
    retry: (tracker: TrackerId, ids: string[]) => void,
  ) => {
    const { settings } = latest.current;
    const token = settings.discogsToken || undefined;
    let active = trackers;
    let updated = 0;
    let stopped = false;

    setCheckingIds(new Set(albumsToCheck.map((a) => a.id)));
    setCheckingTrackers(active);

    const stopTracker = (tracker: TrackerId) => {
      active = active.filter((t) => t !== tracker);
      setCheckingTrackers(active);
      stopped = true;
    };

    for (const [index, album] of albumsToCheck.entries()) {
      if (active.length === 0) break;
      try {
        const detail = await fetchReleaseDetail(album.discogsId, token);
        if (!detail) continue;
        detail.barcode = album.barcode;
        if (!detail.artistDisplay || detail.artistDisplay === 'Unknown') {
          detail.artistDisplay = album.artist;
        }
        const formatQty = album.formatQty ?? carrierQty(detail);
        const results = await Promise.all(active.map(async (tracker) => {
          try {
            const status = await getTrackerStatus(tracker, detail, apiKeyFor(settings, tracker));
            updateAlbum(album.id, { [STATUS_FIELD[tracker]]: status, formatQty });
            return true;
          } catch (err) {
            const left = albumsToCheck.slice(index).map((a) => a.id);
            if (reportTrackerError(err, { retry: () => retry(tracker, left) })) {
              stopTracker(tracker);
            } else if (err instanceof TrackerUnavailableError) {
              stopTracker(tracker);
              notify(err.message, { error: true });
            }
            return false;
          }
        }));
        if (results.some(Boolean)) updated++;
      } catch (err) {
        // Every other release would fail the same way
        if (err instanceof DiscogsError && err.status === 401) {
          notify(discogsErrorMessage(err, ''), { error: true });
          stopped = true;
          break;
        }
        // Continue with remaining items on other failures
      } finally {
        setCheckingIds((prev) => {
          const next = new Set(prev);
          next.delete(album.id);
          return next;
        });
      }
    }

    setCheckingIds(new Set());
    if (!stopped) notify(`Checked ${updated} release${updated !== 1 ? 's' : ''} on ${trackerNames(trackers)}`);
  }, [reportTrackerError, updateAlbum]);

  const run = useCallback(async (
    kind: 'refresh' | 'lookup',
    albumsToCheck: Album[],
    trackers: TrackerId[],
    notify: Notify,
  ) => {
    if (busy.current || trackers.length === 0 || albumsToCheck.length === 0) return;
    busy.current = true;
    setRunning(kind);

    const retry = async (tracker: TrackerId, ids: string[]) => {
      // The other tracker may still be going through the list
      await lastRun.current;
      await run(kind, latest.current.albums.filter((a) => ids.includes(a.id)), [tracker], notify);
    };

    lastRun.current = check(albumsToCheck, trackers, notify, retry).finally(() => {
      busy.current = false;
      setRunning(null);
    });
    await lastRun.current;
  }, [check]);

  const refresh = useCallback(async (albumsToCheck: Album[], notify: Notify) => {
    const trackers = configuredTrackers(latest.current.settings);
    if (trackers.length === 0) {
      notify('Add a RED or OPS key in Settings to check releases', { error: true });
      return;
    }
    await run('refresh', albumsToCheck, trackers, notify);
  }, [run]);

  const lookup = useCallback(
    (albumsToCheck: Album[], notify: Notify) =>
      run('lookup', albumsToCheck, configuredTrackers(latest.current.settings), notify),
    [run],
  );

  const value = useMemo(
    () => ({
      refreshing: running === 'refresh',
      lookupLoading: running === 'lookup',
      checkingIds,
      checkingTrackers,
      busy,
      refresh,
      lookup,
    }),
    [running, checkingIds, checkingTrackers, refresh, lookup],
  );

  return <TrackerCheckContext.Provider value={value}>{children}</TrackerCheckContext.Provider>;
}

export function useTrackerCheck() {
  const ctx = useContext(TrackerCheckContext);
  if (!ctx) throw new Error('useTrackerCheck must be used within TrackerCheckProvider');
  return ctx;
}
