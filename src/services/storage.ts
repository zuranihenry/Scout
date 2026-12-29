import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import type { Album, AlbumList, Settings, StoredLists, TrackerEdition } from '../types';
import { DEFAULT_LIST_ID } from './lists';

const COLLECTION_KEY = 'scout_collection';
const SETTINGS_KEY = 'scout_settings';
const LISTS_KEY = 'scout_lists';
const EDITIONS_KEY = 'scout_editions';
const EXPORT_VERSION = 1;

// Editions are stored by album id, under the status they belong to
type StatusField = 'redStatus' | 'opsStatus';
const STATUS_FIELDS: StatusField[] = ['redStatus', 'opsStatus'];
type StoredEditions = Record<string, Partial<Record<StatusField, TrackerEdition[]>>>;

// API keys are kept in secure storage, not in the settings JSON
type SecretField = 'discogsToken' | 'redApiKey' | 'opsApiKey';
const SECRET_KEYS: Record<SecretField, string> = {
  discogsToken: 'scout_discogs_token',
  redApiKey: 'scout_red_api_key',
  opsApiKey: 'scout_ops_api_key',
};
const SECRET_FIELDS = Object.keys(SECRET_KEYS) as SecretField[];

const DEFAULT_SETTINGS: Settings = {
  discogsToken: '',
  themeMode: 'system',
  redApiKey: '',
  opsApiKey: '',
  frogModeActive: false,
  frogModeFound: false,
  systemColors: true,
};

function migrateAlbums(albums: Album[]): Album[] {
  // Migrate old redStatus objects that lack the 'result' field
  for (const album of albums) {
    if (album.redStatus && !album.redStatus.result) {
      album.redStatus.result = album.redStatus.uploaded ? 'uploaded' : 'not_uploaded';
    }
  }
  return albums;
}

export async function loadCollection(): Promise<Album[]> {
  const json = await AsyncStorage.getItem(COLLECTION_KEY);
  if (!json) return [];
  const albums = JSON.parse(json) as Album[];
  if (!Array.isArray(albums)) throw new Error('Stored collection is not a list');
  migrateAlbums(albums);
  // The next check brings the editions back, so the collection loads without them
  try {
    const editionsJson = await AsyncStorage.getItem(EDITIONS_KEY);
    const stored: StoredEditions | null = editionsJson ? JSON.parse(editionsJson) : null;
    for (const album of albums) {
      for (const field of STATUS_FIELDS) {
        const status = album[field];
        const editions = stored?.[album.id]?.[field];
        if (status && Array.isArray(editions)) status.editions = editions;
      }
    }
  } catch (e) {
    console.warn('Stored editions are unreadable', e);
  }
  return albums;
}

export async function saveCollection(albums: Album[]): Promise<void> {
  const editions: StoredEditions = {};
  for (const album of albums) {
    for (const field of STATUS_FIELDS) {
      const list = album[field]?.editions;
      if (list?.length) editions[album.id] = { ...editions[album.id], [field]: list };
    }
  }
  // Editions go under their own key, so the collection stays small and never depends on them
  await AsyncStorage.setItem(
    COLLECTION_KEY,
    JSON.stringify(albums, (key, value) => (key === 'editions' ? undefined : value)),
  );
  try {
    await AsyncStorage.setItem(EDITIONS_KEY, JSON.stringify(editions));
  } catch (e) {
    console.warn('Could not save the editions', e);
    // Old editions would end up on the new statuses at the next start
    await AsyncStorage.removeItem(EDITIONS_KEY).catch(() => {});
  }
}

export async function loadLists(): Promise<StoredLists> {
  const json = await AsyncStorage.getItem(LISTS_KEY);
  let stored: Partial<StoredLists> | null = null;
  try {
    stored = json ? JSON.parse(json) : null;
  } catch (e) {
    console.warn('Stored lists are unreadable', e);
  }
  // Unreadable lists fall back to Collection only
  const lists = (Array.isArray(stored?.lists) ? stored.lists : []).filter(
    (l) => typeof l?.id === 'string' && typeof l.name === 'string' && l.id !== DEFAULT_LIST_ID,
  );
  const lastListId = lists.find((l) => l.id === stored?.lastListId)?.id ?? DEFAULT_LIST_ID;
  return { lists, lastListId };
}

export async function saveLists(stored: StoredLists): Promise<void> {
  await AsyncStorage.setItem(LISTS_KEY, JSON.stringify(stored));
}

async function readSecret(field: SecretField): Promise<string> {
  try {
    return (await SecureStore.getItemAsync(SECRET_KEYS[field])) ?? '';
  } catch (e) {
    console.warn(`Could not read ${field} from secure storage`, e);
    return '';
  }
}

async function writeSecret(field: SecretField, value: string): Promise<boolean> {
  try {
    if (value) await SecureStore.setItemAsync(SECRET_KEYS[field], value);
    else await SecureStore.deleteItemAsync(SECRET_KEYS[field]);
    return true;
  } catch (e) {
    console.warn(`Could not save ${field} to secure storage`, e);
    return false;
  }
}

function withoutSecrets(settings: Partial<Settings>, fields = SECRET_FIELDS): Partial<Settings> {
  const rest = { ...settings };
  for (const field of fields) delete rest[field];
  return rest;
}

export async function loadSettings(): Promise<Settings> {
  const json = await AsyncStorage.getItem(SETTINGS_KEY);
  const stored: Partial<Settings> = json ? JSON.parse(json) : {};
  const settings = { ...DEFAULT_SETTINGS, ...stored };
  // Older versions kept the keys here, drop them only once secure storage has them
  const legacy = SECRET_FIELDS.filter((field) => field in stored);
  const moved = await Promise.all(legacy.map((field) => writeSecret(field, settings[field])));
  if (legacy.length > 0 && moved.every(Boolean)) {
    await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(withoutSecrets(stored)));
  }
  for (const field of SECRET_FIELDS) {
    if (!legacy.includes(field)) settings[field] = await readSecret(field);
  }
  return settings;
}

export async function saveSettings(settings: Settings): Promise<void> {
  const saved = await Promise.all(SECRET_FIELDS.map((field) => writeSecret(field, settings[field])));
  // A key that secure storage refused stays in the JSON, so it isn't lost and moves on the next load
  const moved = SECRET_FIELDS.filter((_, i) => saved[i]);
  await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(withoutSecrets(settings, moved)));
}

export interface CollectionExport {
  albums: Album[];
  lists: AlbumList[];
}

export function exportCollection(albums: Album[], lists: AlbumList[]): string {
  return JSON.stringify({ app: 'scout', version: EXPORT_VERSION, exportedAt: Date.now(), lists, albums }, null, 2);
}

export function parseCollectionExport(json: string): CollectionExport {
  let data;
  try {
    data = JSON.parse(json);
  } catch {
    throw new Error('This file is not a Scout export');
  }
  if (data?.app !== 'scout' || !Array.isArray(data.albums)) {
    throw new Error('This file is not a Scout export');
  }
  if (data.version > EXPORT_VERSION) {
    throw new Error('This export is from a newer version of Scout');
  }
  // Exports from before lists existed have none
  const lists = (Array.isArray(data.lists) ? data.lists : []).filter(isList);
  return { albums: migrateAlbums(data.albums.filter(isAlbum)), lists };
}

function isList(l: any): l is AlbumList {
  return typeof l?.id === 'string' && typeof l.name === 'string' && l.id !== DEFAULT_LIST_ID;
}

function isAlbum(a: any): a is Album {
  return typeof a?.id === 'string'
    && typeof a.discogsId === 'number'
    && typeof a.title === 'string'
    && typeof a.artist === 'string'
    && typeof a.barcode === 'string'
    && Array.isArray(a.format)
    && Array.isArray(a.genre);
}
