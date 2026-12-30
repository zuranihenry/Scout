import type { Album } from '../types';
import { formatLabel } from './format';
import { trackerStatus, type TrackerId } from './gazelle';
import { albumRowStatus, topRequest, trackerState } from './status';

export type Show = 'all' | 'todo' | 'missing' | 'request';
export type SortBy = 'added' | 'bounty' | 'artist';

export const SHOWS: Show[] = ['all', 'todo', 'missing', 'request'];
export const SORTS: SortBy[] = ['added', 'bounty', 'artist'];

const TODO = ['miss', 'trump', 'rep', 'noflac'];

function requestsOf(album: Album, trackers: TrackerId[]) {
  return trackers.flatMap((tracker) => trackerStatus(album, tracker)?.requests ?? []);
}

export function matchesShow(album: Album, trackers: TrackerId[], show: Show): boolean {
  switch (show) {
    case 'todo':
      return trackers.some((tracker) => TODO.includes(trackerState(trackerStatus(album, tracker), false)));
    case 'missing':
      return trackers.some((tracker) => trackerStatus(album, tracker)?.uploaded === false);
    case 'request':
      return requestsOf(album, trackers).length > 0;
    default:
      return true;
  }
}

/** A sorted copy. Releases that tie keep the order they were added in. */
export function sortAlbums(albums: Album[], trackers: TrackerId[], sortBy: SortBy): Album[] {
  if (sortBy === 'added') return albums;
  if (sortBy === 'artist') {
    return [...albums].sort((a, b) => a.artist.localeCompare(b.artist) || a.title.localeCompare(b.title));
  }
  // A request without bounty still comes before no request
  const bounty = new Map(albums.map((album) => [album.id, topRequest(requestsOf(album, trackers))?.bounty ?? -1]));
  return [...albums].sort((a, b) => bounty.get(b.id)! - bounty.get(a.id)!);
}

/** A list as plain text, one release a line, to share or paste somewhere. */
export function listAsText(name: string, albums: Album[], trackers: TrackerId[]): string {
  const lines = albums.map((album) => {
    const format = formatLabel(album.format, album.formatQty);
    const facts = [album.year, format, album.catalogNumber].filter(Boolean).join(', ');
    const status = albumRowStatus(album, trackers, []);
    const state = [status.tag && `${status.tag.label} ${status.tag.word}`, status.grey, status.bounty]
      .filter(Boolean)
      .join(', ')
      .replace(/\u00a0/g, ' ');
    return `${album.artist} - ${album.title}${facts ? ` (${facts})` : ''}${state ? ` - ${state}` : ''}`;
  });
  return [`${name} (${albums.length})`, ...lines].join('\n');
}
