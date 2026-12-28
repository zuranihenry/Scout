import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import type { DiscogsSearchResult, DiscogsReleaseDetail } from '../types';
import { useSettings } from '../context/SettingsContext';
import { usePressing } from '../context/PressingContext';
import { fetchReleaseDetail, DiscogsError } from '../services/discogs';
import { sharedDetails, matchesDiscQuery, groupIdentifiers, type IdentifierGroup } from '../services/pressings';

const DETAIL_LIMIT = 20;

/** What an expanded pressing lists: its identifiers by type, the format and the notes. */
export function detailSections(detail: DiscogsReleaseDetail): IdentifierGroup[] {
  const formats = detail.formats.map((f) =>
    [Number(f.qty) > 1 ? `${f.qty} × ${f.name}` : f.name, ...(f.descriptions ?? []), f.text]
      .filter(Boolean)
      .join(', '),
  );
  const notes = detail.notes?.trim();
  const sections = groupIdentifiers(detail);
  if (formats.length > 0) sections.push({ title: 'Format', values: formats });
  if (notes) sections.push({ title: 'Notes', values: [notes] });
  return sections;
}

export function usePressingDetails(filtered: DiscogsSearchResult[], query: string) {
  const { settings } = useSettings();
  const token = settings.discogsToken || undefined;
  const { details } = usePressing();
  const discQuery = useDeferredValue(query);
  const pendingRef = useRef(new Map<number, Promise<void>>());
  const prefetchRef = useRef<Promise<void>>(Promise.resolve());
  const [detailsVersion, setDetailsVersion] = useState(0);
  const [prefetchState, setPrefetchState] = useState<'idle' | 'loading' | 'limited'>('idle');

  const results = useMemo(
    () => filtered.filter((c) => matchesDiscQuery(c, details.current.get(c.id) ?? undefined, discQuery)),
    [filtered, discQuery, detailsVersion],
  );

  const summary = useMemo(() => {
    const shared = sharedDetails(results);
    if (shared.length > 0) return `All ${results.length} results: ${shared.map((d) => d.value).join(' · ')}`;
    if (results.length > 0) return `${results.length} result${results.length !== 1 ? 's' : ''}`;
    return '';
  }, [results]);

  // Fetch a release's details once, sharing a request that is already running
  const loadDetail = useCallback((id: number) => {
    let request = pendingRef.current.get(id);
    if (!request) {
      request = fetchReleaseDetail(id, token)
        .then((detail) => {
          details.current.set(id, detail);
        })
        .finally(() => {
          pendingRef.current.delete(id);
          setDetailsVersion((v) => v + 1);
        });
      pendingRef.current.set(id, request);
      setDetailsVersion((v) => v + 1);
    }
    return request;
  }, [token, details]);

  // Once the filters leave a few candidates, fetch their details so the disc
  // search can also match identifiers and notes. One request at a time to go
  // easy on Discogs' rate limit; editing the search retries after a 429.
  const prefetchKey = query.trim() && filtered.length <= DETAIL_LIMIT
    ? filtered.map((c) => c.id).join(',')
    : '';

  useEffect(() => {
    const ids = prefetchKey.split(',').filter(Boolean).map(Number).filter((id) => !details.current.has(id));
    if (ids.length === 0) return;
    let cancelled = false;
    const previous = prefetchRef.current;
    setPrefetchState('loading');
    prefetchRef.current = (async () => {
      // Let a cancelled run finish its request first
      await previous;
      for (const id of ids) {
        if (cancelled) return;
        if (details.current.has(id)) continue;
        try {
          await loadDetail(id);
        } catch (err) {
          if (err instanceof DiscogsError && err.status === 429) {
            if (!cancelled) setPrefetchState('limited');
            return;
          }
          // A rejected token fails for every release
          if (err instanceof DiscogsError && err.status === 401) break;
        }
      }
      if (!cancelled) setPrefetchState('idle');
    })();
    return () => {
      cancelled = true;
      setPrefetchState('idle');
    };
  }, [prefetchKey, query, loadDetail, details]);

  return {
    results,
    summary,
    detail: (id: number) => details.current.get(id),
    loading: (id: number) => pendingRef.current.has(id),
    load: (id: number) => {
      loadDetail(id).catch(() => {});
    },
    searching: prefetchState === 'loading',
    rateLimited: prefetchState === 'limited',
    tooMany: !!query.trim() && filtered.length > DETAIL_LIMIT,
  };
}
