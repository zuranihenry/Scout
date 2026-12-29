import type { TrackerStatus } from '../types';
import { TRACKERS, type TrackerId } from './gazelle';

export const DISCOGS_URL = 'https://www.discogs.com';
export const DISCOGS_NOTICE = "This application uses Discogs' API but is not affiliated with, sponsored or endorsed by Discogs. 'Discogs' is a trademark of Zink Media, LLC.";
export const DISCOGS_TOKEN_URL = 'https://www.discogs.com/settings/developers';
export const GITHUB_URL = 'https://github.com/zuranihenry/Scout';
export const FROGGO_URL = 'https://redacted.sh/user.php?action=search&search=froggo';
export const ZURANI_URL = 'https://redacted.sh/user.php?action=search&search=Zurani';
export const UNOFFICIAL_RULE_URL = 'https://redacted.sh/rules.php?p=upload#r2.1.16.3';

export function discogsReleaseUrl(discogsId: number): string {
  return `${DISCOGS_URL}/release/${discogsId}`;
}

/** The matched torrent, or just its group for statuses saved without a torrent. */
export function torrentUrl(tracker: TrackerId, status: TrackerStatus): string | null {
  if (!status.matchedGroupId) return null;
  const url = `${TRACKERS[tracker].siteUrl}/torrents.php?id=${status.matchedGroupId}`;
  return status.matchedTorrentId ? `${url}&torrentid=${status.matchedTorrentId}` : url;
}

export function requestUrl(tracker: TrackerId, requestId: number): string {
  return `${TRACKERS[tracker].siteUrl}/requests.php?action=view&id=${requestId}`;
}
