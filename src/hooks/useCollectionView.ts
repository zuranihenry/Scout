import { useCallback, useMemo, useRef, useState } from 'react';
import { Share } from 'react-native';
import { useCollection } from '../context/CollectionContext';
import { useSettings } from '../context/SettingsContext';
import { useTrackerCheck } from '../context/TrackerCheckContext';
import { configuredTrackers, trackerStatus, TRACKERS, type TrackerId } from '../services/gazelle';
import { duplicateIds } from '../services/format';
import { DEFAULT_LIST_ID, albumListId, countByList, findList, listNameError } from '../services/lists';
import { albumRowStatus } from '../services/status';
import { listAsText, matchesShow, sortAlbums, type Show, type SortBy } from '../services/view';
import type { AlbumList } from '../types';
import type { Notify } from './useNotice';
import { useSelection } from './useSelection';

function releases(count: number): string {
  return `${count} release${count !== 1 ? 's' : ''}`;
}

/** The open list with its rows, and everything that can be done to it. */
export function useCollectionView(notify: Notify) {
  const collection = useCollection();
  const { albums: allAlbums, lists, isLoading, loadError, removeAlbums, moveAlbums, createList, deleteList } = collection;
  const { settings } = useSettings();
  const check = useTrackerCheck();
  const { refreshing, checkingIds, checkingTrackers } = check;
  const [activeListId, setActiveListId] = useState(DEFAULT_LIST_ID);
  const [show, setShow] = useState<Show>('all');
  const [sortBy, setSortBy] = useState<SortBy>('added');

  const activeList = findList(lists, activeListId);
  const listAlbums = useMemo(
    () => allAlbums.filter((a) => albumListId(a) === activeList.id),
    [allAlbums, activeList.id],
  );
  const listCounts = useMemo<Record<string, number>>(() => Object.fromEntries(countByList(allAlbums)), [allAlbums]);
  const trackers = useMemo(() => configuredTrackers(settings), [settings]);
  const albums = useMemo(
    () => sortAlbums(show === 'all' ? listAlbums : listAlbums.filter((a) => matchesShow(a, trackers, show)), trackers, sortBy),
    [listAlbums, trackers, show, sortBy],
  );
  const status = useMemo(
    () => new Map(albums.map((a) => [a.id, albumRowStatus(a, trackers, checkingIds.has(a.id) ? checkingTrackers : [])])),
    [albums, trackers, checkingIds, checkingTrackers],
  );
  const duplicates = useMemo(() => duplicateIds(albums), [albums]);

  let empty: 'error' | 'none' | 'list' | 'filter' | null = null;
  if (loadError) empty = 'error';
  else if (!isLoading && listAlbums.length === 0) {
    empty = activeList.id === DEFAULT_LIST_ID && allAlbums.length === 0 ? 'none' : 'list';
  } else if (!isLoading && albums.length === 0) empty = 'filter';

  const selection = useSelection(albums, () => !refreshing);
  const { exit, selectWhere } = selection;

  const selectList = useCallback((id: string) => {
    exit();
    setActiveListId(id);
  }, [exit]);

  const remove = useCallback((ids: string[]) => {
    removeAlbums(ids);
    exit();
    notify(`Deleted ${releases(ids.length)}`);
  }, [removeAlbums, exit, notify]);

  // A list made just now isn't in lists until the next render
  const newList = useRef<AlbumList | null>(null);

  const move = useCallback((ids: string[], listId: string) => {
    const list = newList.current?.id === listId ? newList.current : findList(lists, listId);
    moveAlbums(ids, listId);
    exit();
    notify(`Moved ${releases(ids.length)} to ${list.name}`);
  }, [lists, moveAlbums, exit, notify]);

  const addList = (name: string): AlbumList | string => {
    const error = listNameError(name, lists);
    if (error) return error;
    newList.current = createList(name);
    return newList.current;
  };

  const renameList = (list: AlbumList, name: string): string | null => {
    const error = listNameError(name, lists, list.id);
    if (!error) collection.renameList(list.id, name);
    return error;
  };

  const removeList = (list: AlbumList) => {
    deleteList(list.id);
    if (list.id === activeList.id) selectList(DEFAULT_LIST_ID);
  };

  const selectMissing = (tracker: TrackerId) => {
    if (selectWhere((a) => trackerStatus(a, tracker)?.uploaded === false) === 0) {
      notify(`No releases are missing on ${TRACKERS[tracker].name}`, { error: true });
    }
  };

  const selectUnchecked = () => {
    if (selectWhere((a) => trackers.some((tracker) => !trackerStatus(a, tracker))) === 0) {
      notify('Every release has been checked', { error: true });
    }
  };

  return {
    loading: isLoading,
    loadError,
    lists,
    activeList,
    listCounts,
    selectList,
    albums,
    listSize: listAlbums.length,
    show,
    setShow,
    sortBy,
    setSortBy,
    trackers,
    status,
    duplicates,
    empty,
    selection,
    check,
    canSort: selection.active && !refreshing && show === 'all' && sortBy === 'added',
    refresh: () => {
      if (!selection.active) check.refresh(listAlbums, notify);
    },
    search: (ids: string[]) => {
      check.lookup(albums.filter((a) => ids.includes(a.id)), notify);
    },
    remove,
    move,
    reorder: (from: number, to: number) => collection.reorder(activeList.id, from, to),
    addList,
    renameList,
    removeList,
    share: () => {
      Share.share({ message: listAsText(activeList.name, albums, trackers) }).catch(() => {});
    },
    selectMissing,
    selectUnchecked,
  };
}
