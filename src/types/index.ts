import type { ColorValue } from 'react-native';

// -- Album (persisted) ----------------------------------------------

export interface Album {
  id: string;
  discogsId: number;
  barcode: string;
  title: string;
  artist: string;
  year: number | null;
  thumb: string;
  coverImage: string;
  genre: string[];
  format: string[];
  catalogNumber: string;
  country?: string;
  formatQty?: number;           // Count of the first carrier, saved when above one
  vinylText?: string;           // Discogs' free text for the vinyl, e.g. "Blue Translucent"
  addedAt: number;
  redStatus?: TrackerStatus;
  opsStatus?: TrackerStatus;
  pressingConfirmed?: boolean;  // Only false is saved, missing means confirmed
  listId?: string;              // Missing means the Collection list
}

// -- Lists (persisted) ----------------------------------------------

export interface AlbumList {
  id: string;
  name: string;
}

export interface StoredLists {
  lists: AlbumList[];  // Custom lists, Collection is built in
  lastListId: string;  // The list scans were last added to
}

// -- Discogs types --------------------------------------------------

export interface DiscogsSearchResult {
  id: number;
  title: string;           // "Artist - Title"
  year: string;
  thumb: string;
  cover_image: string;
  genre: string[];
  format: string[];        // From search: ["CD", "Album"]
  catno: string;
  resource_url: string;
  type: string;            // "release", "master", etc.
  country?: string;
  label?: string[];
  barcode?: string[];
  formats?: DiscogsFormat[];
  community?: { have?: number; want?: number };
}

export interface DiscogsSearchResponse {
  pagination: {
    page: number;
    pages: number;
    per_page: number;
    items: number;
  };
  results: DiscogsSearchResult[];
}

export interface DiscogsTrack {
  position: string;
  type_: string;           // "track", "heading", "index"
  title: string;
  duration: string;        // "3:45" or ""
}

export interface DiscogsLabel {
  name: string;
  catno: string;
}

export interface DiscogsFormat {
  name: string;            // "CD", "Vinyl", "Cassette"
  qty: string;
  descriptions?: string[]; // ["Album", "Reissue", "Remastered"]
  text?: string;           // Free text, e.g. "Gatefold"
}

export interface DiscogsIdentifier {
  type: string;            // "Barcode", "Matrix / Runout", etc.
  value: string;
  description?: string;    // "Side A", "Text", etc.
}

export interface DiscogsArtistCredit {
  name: string;
  anv: string;             // Artist Name Variation (display name)
  join: string;
  id: number;
}

export interface DiscogsReleaseDetail {
  id: number;
  title: string;
  year: number | null;
  country: string;
  formats: DiscogsFormat[];
  labels: DiscogsLabel[];
  identifiers: DiscogsIdentifier[];
  tracklist: DiscogsTrack[];
  artists: DiscogsArtistCredit[];
  images?: { type: string; uri: string; uri150: string }[];
  notes?: string;
  artistDisplay: string;   // Resolved by resolveArtistName()
  barcode: string;         // Set by caller (scanned barcode)
}

// -- Gazelle tracker types (RED, OPS) --------------------------------

// From action=artist - torrentgroup[].torrent[] (singular key!)
export interface GazelleArtistTorrent {
  id: number;
  groupId: number;
  media: string;
  format: string;
  encoding: string;
  remasterYear: number;
  remastered: boolean;
  remasterTitle: string;
  remasterRecordLabel: string;
  // NOTE: remasterCatalogueNumber is NOT in this endpoint
  fileCount: number;
}

export interface GazelleArtistTorrentGroup {
  groupId: number;
  groupName: string;
  groupYear: number;
  groupRecordLabel: string;
  groupCatalogueNumber: string;
  releaseType: number;     // 1=Album, 5=EP, 7=Compilation, 9=Single, etc.
  torrent: GazelleArtistTorrent[];  // singular "torrent" key from API
}

export interface GazelleArtistRequest {
  requestId: number;
  categoryId?: number;
  title: string;
  year: number;
  bounty: number;
}

// From action=torrentgroup - torrents[] (plural key!)
export interface GazelleGroupTorrent {
  id: number;
  media: string;
  format: string;
  encoding: string;
  remastered?: boolean;             // Not on OPS
  remasterYear: number | null;      // Null or 0 on OPS for an unknown edition
  remasterTitle: string;
  remasterRecordLabel: string;
  remasterCatalogueNumber: string;  // ONLY available here
  fileCount: number;
  fileList: string;
  description: string;
  trumpable?: boolean;              // Marked trumpable by the tracker
  trumpable_reasons?: string[];     // OPS: open reports and missing lineage
}

export interface GazelleGroupDetail {
  group: {
    id: number;
    name: string;
    year: number;
    recordLabel: string;
    catalogueNumber: string;
    releaseType: number;
    bbBody?: string;
    wikiBBcode?: string;              // OPS has this instead of bbBody
    wikiBody: string;
  };
  torrents: GazelleGroupTorrent[];
}

export type TrackerMatchResult = 'uploaded' | 'not_uploaded';

export interface TrackerRequest {
  requestId: number;
  title: string;
  year: number;
  bounty: number;
  formatList: string;
}

export interface TrackerEdition {
  year: number | null;
  label: string;
  catalogNumber: string;
  media: string;
  formats: string[];          // "FLAC", "FLAC 24bit", "MP3 V0"
}

export interface TrackerStatus {
  result: TrackerMatchResult;
  uploaded: boolean;          // Backwards compat: result === 'uploaded'
  trumpable: boolean;         // The tracker marked all of the edition's lossless torrents trumpable
  reported?: string[];        // OPS: why all of them are reported, instead of trumpable
  losslessMissing?: boolean;  // The edition has no lossless torrent yet
  otherEditionCount: number;
  requestCount: number;
  requests: TrackerRequest[];
  checkedAt: number;
  matchedGroupId?: number;
  matchedTorrentId?: number;
  editions?: TrackerEdition[];  // Other editions on the tracker, stored apart from the album
}

// -- Settings and Theme ---------------------------------------------

export type ThemeMode = 'light' | 'dark' | 'system';

export interface Settings {
  discogsToken: string;
  themeMode: ThemeMode;
  redApiKey: string;
  opsApiKey: string;
  frogModeActive: boolean;
  frogModeFound: boolean;
  systemColors: boolean;
}

export interface Palette {
  dark: boolean;
  // Plain strings, SVG can't take platform colors
  accent: string;
  solid: string;
  onSolid: string;
  tagTint: string;
  tagTintCard: string;
  onTagTint: string;
  ground: string;
  edge: string;
  line: string;
  lineFaint: string;
  crate: string;
  sleeve: string;
  sleeveLine: string;
  placeholder: string;
  text: ColorValue;
  muted: ColorValue;
  quiet: ColorValue;
  faint: ColorValue;
  accentText: ColorValue;
  tabBar: {
    tintColor: string;
    backgroundColor?: string;
    indicatorColor?: string;
    rippleColor?: string;
    iconColor?: { default: string; selected: string };
    labelStyle?: { default: { color: string }; selected: { color: string } };
  };
}
