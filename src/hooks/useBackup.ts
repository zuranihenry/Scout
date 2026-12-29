import { useCallback } from 'react';
import { Directory, File } from 'expo-file-system';
import { useCollection } from '../context/CollectionContext';
import { DEFAULT_LIST_ID } from '../services/lists';
import { exportCollection, parseCollectionExport } from '../services/storage';

function releases(count: number): string {
  return `${count} release${count !== 1 ? 's' : ''}`;
}

function isCancelled(e: unknown): boolean {
  return /CANCELL?ED$/.test((e as { code?: string })?.code ?? '');
}

/** Saves the collection to a file and reads one back. Both resolve to what to tell the user, or null after a cancel. */
export function useBackup() {
  const { albums, lists, importCollection } = useCollection();

  const exportToFile = useCallback(async (): Promise<string | null> => {
    try {
      const directory = await Directory.pickDirectoryAsync();
      const date = new Date().toISOString().slice(0, 10);
      const file = directory.createFile(`scout-collection-${date}.json`, 'application/json');
      file.write(exportCollection(albums, lists.filter((l) => l.id !== DEFAULT_LIST_ID)));
      return `Exported ${releases(albums.length)}`;
    } catch (e) {
      return isCancelled(e) ? null : 'Could not save the export';
    }
  }, [albums, lists]);

  const importFromFile = useCallback(async (): Promise<string | null> => {
    let json: string;
    try {
      const picked = await File.pickFileAsync();
      if (picked.canceled) return null;
      json = await picked.result.text();
    } catch (e) {
      return isCancelled(e) ? null : 'Could not read the file';
    }
    try {
      return `Imported ${releases(importCollection(parseCollectionExport(json)))}`;
    } catch (e) {
      return (e as Error).message;
    }
  }, [importCollection]);

  return { exportToFile, importFromFile };
}
