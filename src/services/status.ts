import type { Album, TrackerEdition, TrackerRequest, TrackerStatus } from '../types';
import { mediaLabel } from './format';
import { TRACKERS, trackerStatus, type TrackerId } from './gazelle';

export type TrackerState = 'miss' | 'trump' | 'rep' | 'noflac' | 'unk' | 'wait' | 'ok';

export interface RowStatus {
  tag: { label: string; word: string; filled: boolean } | null;
  grey: string;
  bounty: string | null;
  spoken: string;
  key: string;  // Tag, grey text and bounty joined, to compare two rows
}

const WORDS: Record<TrackerState, string> = {
  miss: 'missing',
  trump: 'trumpable',
  rep: 'reported',
  noflac: 'no FLAC',
  unk: 'not checked',
  wait: 'checking…',
  ok: 'ok',
};

// What needs doing comes first
const RANK: Record<TrackerState, number> = { miss: 0, trump: 1, rep: 1, noflac: 2, unk: 3, wait: 4, ok: 5 };

export function formatBounty(bytes: number): string {
  if (bytes >= 1073741824) return `${(bytes / 1073741824).toFixed(1)} GB`;
  if (bytes >= 1048576) return `${(bytes / 1048576).toFixed(0)} MB`;
  return `${(bytes / 1024).toFixed(0)} KB`;
}

export function trackerState(status: TrackerStatus | undefined, checking: boolean): TrackerState {
  if (checking) return 'wait';
  if (!status) return 'unk';
  if (!status.uploaded) return 'miss';
  if (status.trumpable) return 'trump';
  if (status.reported) return 'rep';
  if (status.losslessMissing) return 'noflac';
  return 'ok';
}

/** The request with the highest bounty. */
export function topRequest(requests: TrackerRequest[] | undefined): TrackerRequest | null {
  let top: TrackerRequest | null = null;
  for (const request of requests ?? []) {
    if (!top || request.bounty > top.bounty) top = request;
  }
  return top;
}

/** The line under the artist: one tag for the most urgent state, the rest as grey text, then the request. */
export function rowStatus(states: [TrackerId, TrackerState][], requests: TrackerRequest[]): RowStatus {
  const groups: { names: string[]; state: TrackerState }[] = [];
  for (const [tracker, state] of states) {
    const group = groups.find((g) => g.state === state);
    if (group) group.names.push(TRACKERS[tracker].name);
    else groups.push({ names: [TRACKERS[tracker].name], state });
  }
  groups.sort((a, b) => RANK[a.state] - RANK[b.state]);
  // ok goes without saying next to anything else
  const shown = groups.length > 1 ? groups.filter((g) => g.state !== 'ok') : groups;

  const first = shown[0];
  // Non-breaking spaces, so the tag only wraps between the trackers and the word
  const tag = first && RANK[first.state] < RANK.unk
    ? { label: first.names.join('\u00a0+\u00a0'), word: WORDS[first.state].replace(' ', '\u00a0'), filled: first.state === 'miss' }
    : null;
  const grey = shown
    .slice(tag ? 1 : 0)
    .map((g) => `${g.names.join(' + ')} ${WORDS[g.state]}`)
    .join(' · ');

  const top = topRequest(requests);
  const bounty = top ? (top.bounty > 0 ? `${formatBounty(top.bounty)} bounty` : 'request') : null;

  const spoken = groups.map((g) => `${g.names.join(' and ')} ${WORDS[g.state].replace('…', '')}`);
  if (top) spoken.push(top.bounty > 0 ? `request with ${bounty}` : 'request');

  return { tag, grey, bounty, spoken: spoken.join(', '), key: [tag?.label, tag?.word, grey, bounty].join('|') };
}

/** An album's line for the trackers that have a key. checking lists the trackers being asked right now. */
export function albumRowStatus(album: Album, trackers: TrackerId[], checking: TrackerId[]): RowStatus {
  const statuses = trackers.map((tracker) => trackerStatus(album, tracker));
  return rowStatus(
    trackers.map((tracker, i) => [tracker, trackerState(statuses[i], checking.includes(tracker))]),
    statuses.flatMap((status) => status?.requests ?? []),
  );
}

/** The texts for one entry in the list of other editions. */
export function editionText(edition: TrackerEdition): { head: string; catalog: string; media: string; formats: string } {
  return {
    head: [edition.year, edition.label].filter(Boolean).join(' · '),
    catalog: edition.catalogNumber,
    media: mediaLabel(edition.media),
    formats: edition.formats.join(', '),
  };
}
