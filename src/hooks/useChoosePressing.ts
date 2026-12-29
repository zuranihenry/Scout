import { useCallback, useRef, useState } from 'react';
import { useCollection } from '../context/CollectionContext';
import { usePressing } from '../context/PressingContext';
import { useSettings } from '../context/SettingsContext';
import { useTrackerCheck } from '../context/TrackerCheckContext';
import { albumFromRelease } from '../services/album';
import { fetchReleaseDetail, searchByBarcode, discogsErrorMessage } from '../services/discogs';
import type { Album, DiscogsSearchResult, DiscogsReleaseDetail } from '../types';
import type { Notify } from './useNotice';

/** Lets the user pick the pressing of an album that is already in the collection. */
export function useChoosePressing(notify: Notify) {
  const { updateAlbum } = useCollection();
  const { settings } = useSettings();
  const { busy, lookup } = useTrackerCheck();
  const { open, update, close } = usePressing();
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const choosingRef = useRef(false);
  // The picker can stay open while the token changes
  const tokenRef = useRef(settings.discogsToken);
  tokenRef.current = settings.discogsToken;

  const openPicker = useCallback((album: Album, releases: DiscogsSearchResult[]) => {
    let candidates = releases;
    let unavailableId: number | null = null;

    const select = async (selected: DiscogsSearchResult, cached?: DiscogsReleaseDetail) => {
      if (selected.id === album.discogsId) {
        updateAlbum(album.id, { pressingConfirmed: undefined });
        close(id);
        notify('Pressing confirmed');
        return;
      }
      let detail: DiscogsReleaseDetail | null;
      update(id, { loading: true });
      try {
        detail = cached ?? await fetchReleaseDetail(selected.id, tokenRef.current || undefined);
      } catch (err) {
        update(id, { error: discogsErrorMessage(err, "Couldn't reach Discogs."), errorRemovable: false });
        return;
      } finally {
        update(id, { loading: false });
      }
      if (!detail) {
        unavailableId = selected.id;
        update(id, { error: 'Release details unavailable', errorRemovable: true });
        return;
      }
      const changes = { ...albumFromRelease(selected, detail), pressingConfirmed: undefined, redStatus: undefined, opsStatus: undefined };
      updateAlbum(album.id, changes);
      close(id);
      notify('Pressing updated');
      // The tracker statuses were for the old pressing, so check the new one
      lookup([{ ...album, ...changes }], (text, opts) => {
        if (opts?.error) notify(text, opts);
      });
    };

    const id = open({
      candidates,
      currentId: album.discogsId,
      loading: false,
      error: null,
      errorRemovable: false,
      onSelect: select,
      onErrorDismiss: () => {
        candidates = candidates.filter((c) => c.id !== unavailableId);
        update(id, { candidates, error: null, errorRemovable: false });
      },
      onDismiss: () => close(id),
    });
  }, [open, update, close, updateAlbum, lookup, notify]);

  const choose = useCallback(async (album: Album) => {
    if (choosingRef.current) return;
    // A tracker check that is still running would save a status for the old pressing
    if (busy.current) {
      notify('Wait for the tracker check to finish', { error: true });
      return;
    }
    choosingRef.current = true;
    setLoadingId(album.id);
    try {
      const results = await searchByBarcode(album.barcode, tokenRef.current || undefined);
      // A tracker check may have started while searching
      if (busy.current) {
        notify('Wait for the tracker check to finish', { error: true });
        return;
      }
      const releases = results.filter((r) => r.type === 'release');
      if (releases.length === 0) {
        notify('No results for this barcode', { error: true });
        return;
      }
      openPicker(album, releases);
    } catch (err) {
      notify(discogsErrorMessage(err, "Couldn't reach Discogs."), { error: true });
    } finally {
      choosingRef.current = false;
      setLoadingId(null);
    }
  }, [busy, notify, openPicker]);

  return { loadingId, choose };
}
