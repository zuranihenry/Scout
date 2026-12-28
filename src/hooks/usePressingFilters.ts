import { useCallback, useMemo, useState } from 'react';
import type { DiscogsSearchResult } from '../types';
import { parseArtistTitle, stripDiscogsDisambiguator } from '../services/discogs';
import { sortByPopularity, formatNames } from '../services/pressings';

export type PressingFilter = 'format' | 'year' | 'country' | 'title' | 'artist' | 'label';

type Chosen = Record<PressingFilter, string | null>;

const FILTERS: { key: PressingFilter; label: string }[] = [
  { key: 'format', label: 'Format' },
  { key: 'year', label: 'Year' },
  { key: 'country', label: 'Country' },
  { key: 'title', label: 'Title' },
  { key: 'artist', label: 'Artist' },
  { key: 'label', label: 'Label' },
];

const nothingChosen: Chosen = { format: null, year: null, country: null, title: null, artist: null, label: null };

function filterValues(c: DiscogsSearchResult): Record<PressingFilter, string[]> {
  const { artist, title } = parseArtistTitle(c.title);
  return {
    format: formatNames(c),
    year: [c.year],
    country: [c.country ?? ''],
    title: [title],
    artist: [artist],
    label: (c.label ?? []).map(stripDiscogsDisambiguator),
  };
}

export function usePressingFilters(candidates: DiscogsSearchResult[]) {
  const [chosen, setChosen] = useState(nothingChosen);
  const [query, setQuery] = useState('');

  const sorted = useMemo(() => sortByPopularity(candidates), [candidates]);

  const { filtered, filters } = useMemo(() => {
    const values = new Map(sorted.map((c) => [c.id, filterValues(c)] as const));
    const passes = (c: DiscogsSearchResult, skip?: PressingFilter) => FILTERS.every(({ key }) => {
      const value = chosen[key];
      return key === skip || !value || values.get(c.id)![key].includes(value);
    });
    return {
      filtered: sorted.filter((c) => passes(c)),
      filters: FILTERS.map(({ key, label }) => {
        // Each filter offers the values that the other filters leave
        const left = sorted.filter((c) => passes(c, key)).flatMap((c) => values.get(c.id)![key]);
        return { key, label, options: [...new Set(left)].filter(Boolean).sort(), value: chosen[key] };
      }).filter((filter) => filter.options.length > 1 || filter.value),
    };
  }, [sorted, chosen]);

  const setFilter = useCallback((key: PressingFilter, value: string | null) => {
    setChosen((prev) => ({ ...prev, [key]: value }));
  }, []);

  const clear = useCallback(() => setChosen(nothingChosen), []);

  return { query, setQuery, filters, setFilter, clear, filtered };
}
