import React, { useCallback, useRef } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text } from 'react-native';
import Animated, { useAnimatedRef } from 'react-native-reanimated';
import Sortable from 'react-native-sortables';
import type { SortableGridRenderItem } from 'react-native-sortables';
import * as Haptics from 'expo-haptics';
import { Color, Link, Stack, router } from 'expo-router';
import type { Album, AlbumList } from '../types';
import { useSettings } from '../context/SettingsContext';
import { useCollectionView } from '../hooks/useCollectionView';
import { useTabBarHidden } from '../hooks/useTabBarHidden';
import { DEFAULT_LIST_ID } from '../services/lists';
import { TRACKERS, trackerNames } from '../services/gazelle';
import { usePalette } from '../theme/palette';
import { AlbumRow } from '../components/AlbumRow.ios';
import Crate from '../components/Crate';
import ListMenu from '../components/ListMenu';
import PillButton from '../components/PillButton';
import { confirmDelete, notify, promptListName } from '../components/alerts';
import { SHOWS, SORTS, type Show, type SortBy } from '../services/view';

const EMPTY_TEXT = {
  none: ['No Releases Yet', 'Scan a barcode to add your first release.'],
  list: ['No Releases in This List', 'Move releases here from Collection, or scan into this list.'],
  error: ["Couldn't Load Your Collection", "Restart the app to try again. New scans won't be saved until it loads."],
  filter: ['Nothing to Show', 'No release in this list matches the filter.'],
};

const SHOW_NAMES: Record<Show, string> = { all: 'All Releases', todo: 'Needs Work', missing: 'Missing', request: 'With Request' };
const SORT_NAMES: Record<SortBy, string> = { added: 'Date Added', bounty: 'Bounty', artist: 'Artist' };

export default function CollectionScreen() {
  const palette = usePalette();
  const { settings } = useSettings();
  const view = useCollectionView(notify);
  const { albums, lists, activeList, trackers, status, duplicates, empty, selection, check, canSort } = view;
  const { refreshing, lookupLoading } = check;
  const scrollRef = useAnimatedRef<Animated.ScrollView>();

  const busy = refreshing || lookupLoading;
  const names = trackerNames(trackers);
  const selectedIds = [...selection.ids];
  const nothingSelected = selection.count === 0;
  const unavailable = view.loading || view.loadError || refreshing;
  const ownList = activeList.id !== DEFAULT_LIST_ID;

  useTabBarHidden(selection.active);

  // Rows can keep old callbacks, so these read the view from a ref
  const viewRef = useRef(view);
  viewRef.current = view;

  const createList = useCallback((onCreate: (list: AlbumList) => void) => {
    promptListName((name) => {
      const list = viewRef.current.addList(name);
      if (typeof list === 'string') return list;
      onCreate(list);
      return null;
    });
  }, []);

  const moveToNewList = useCallback(
    (ids: string[]) => createList((list) => viewRef.current.move(ids, list.id)),
    [createList],
  );

  const removeReleases = useCallback((ids: string[]) => {
    const label = ids.length === 1 ? 'Delete Release' : `Delete ${ids.length} Releases`;
    confirmDelete(label, "This can't be undone.", () => viewRef.current.remove(ids));
  }, []);

  const removeList = () => {
    const count = view.listCounts[activeList.id] ?? 0;
    let message: string | undefined;
    if (count === 1) message = 'Its 1 release moves to Collection.';
    else if (count > 1) message = `Its ${count} releases move to Collection.`;
    confirmDelete('Delete List', message, () => view.removeList(activeList));
  };

  const handlePress = useCallback((album: Album) => viewRef.current.selection.toggle(album.id), []);

  const handleMove = useCallback((album: Album, by: number) => {
    const from = viewRef.current.albums.findIndex((a) => a.id === album.id);
    viewRef.current.reorder(from, from + by);
  }, []);

  const rowMenu = useCallback(({ id }: Album) => (
    <Link.Menu>
      <Link.MenuAction
        icon="checkmark.circle"
        disabled={refreshing}
        onPress={() => viewRef.current.selection.enter(id)}
      >
        Select
      </Link.MenuAction>
      <Link.Menu title="Move to List…" icon="list.bullet">
        {lists.filter((list) => list.id !== activeList.id).map((list) => (
          <Link.MenuAction key={list.id} onPress={() => viewRef.current.move([id], list.id)}>
            {list.name}
          </Link.MenuAction>
        ))}
        <Link.MenuAction onPress={() => moveToNewList([id])}>New List…</Link.MenuAction>
      </Link.Menu>
      {!!names && (
        <Link.MenuAction icon="magnifyingglass" disabled={busy} onPress={() => viewRef.current.search([id])}>
          {`Search on ${names}`}
        </Link.MenuAction>
      )}
      <Link.Menu inline>
        <Link.MenuAction icon="trash" destructive onPress={() => removeReleases([id])}>Delete</Link.MenuAction>
      </Link.Menu>
    </Link.Menu>
  ), [lists, activeList.id, names, refreshing, busy, moveToNewList, removeReleases]);

  const renderItem = useCallback<SortableGridRenderItem<Album>>(
    ({ item, index }) => (
      <AlbumRow
        album={item}
        status={status.get(item.id)!}
        catalog={duplicates.has(item.id)}
        frog={settings.frogModeActive}
        first={index === 0}
        selecting={selection.active}
        selected={selection.ids.has(item.id)}
        onPress={handlePress}
        onMove={canSort ? handleMove : undefined}
        menu={rowMenu}
      />
    ),
    [status, duplicates, settings.frogModeActive, selection.active, selection.ids, canSort, handlePress, handleMove, rowMenu],
  );

  const keyExtractor = useCallback((item: Album) => item.id, []);

  return (
    <>
      {selection.active ? (
        <>
          <Stack.Title style={{ color: palette.text }}>{`${selection.count} Selected`}</Stack.Title>
          <Stack.Toolbar placement="left">
            <Stack.Toolbar.Button onPress={selection.selectAll}>Select All</Stack.Toolbar.Button>
          </Stack.Toolbar>
          <Stack.Toolbar placement="right">
            <Stack.Toolbar.Button
              icon="checkmark"
              variant="prominent"
              tintColor={palette.solid}
              accessibilityLabel="Done"
              onPress={selection.exit}
            />
          </Stack.Toolbar>
        </>
      ) : (
        <>
          {/* The back button of the details needs a title in text. Rows would show through a custom title. */}
          <Stack.Screen
            options={{
              title: activeList.name,
              headerBlurEffect: 'systemChromeMaterial',
            }}
          />
          <Stack.Title asChild>
            <ListMenu
              lists={lists}
              counts={view.listCounts}
              activeId={activeList.id}
              onSelect={view.selectList}
              onNew={() => createList((list) => viewRef.current.selectList(list.id))}
              disabled={unavailable}
            />
          </Stack.Title>
          <Stack.Toolbar placement="right">
            <Stack.Toolbar.Button
              separateBackground
              disabled={unavailable || albums.length === 0}
              onPress={() => selection.enter()}
            >
              Select
            </Stack.Toolbar.Button>
            <Stack.Toolbar.Menu
              icon={view.show === 'all' ? 'ellipsis' : 'line.3.horizontal.decrease'}
              accessibilityLabel={view.show === 'all' ? 'More' : `More, showing ${SHOW_NAMES[view.show]}`}
              disabled={unavailable || (view.listSize === 0 && !ownList)}
            >
              <Stack.Toolbar.MenuAction disabled={lookupLoading || view.listSize === 0} onPress={view.refresh}>
                Refresh Status
              </Stack.Toolbar.MenuAction>
              {trackers.map((tracker) => (
                <Stack.Toolbar.MenuAction
                  key={tracker}
                  disabled={albums.length === 0}
                  onPress={() => view.selectMissing(tracker)}
                >
                  {`Select Missing on ${TRACKERS[tracker].name}`}
                </Stack.Toolbar.MenuAction>
              ))}
              {trackers.length > 0 && (
                <Stack.Toolbar.MenuAction disabled={albums.length === 0} onPress={view.selectUnchecked}>
                  Select Not Checked
                </Stack.Toolbar.MenuAction>
              )}
              <Stack.Toolbar.Menu inline>
                <Stack.Toolbar.Menu title="Show" icon="line.3.horizontal.decrease">
                  {SHOWS.map((show) => (
                    <Stack.Toolbar.MenuAction key={show} isOn={view.show === show} onPress={() => view.setShow(show)}>
                      {SHOW_NAMES[show]}
                    </Stack.Toolbar.MenuAction>
                  ))}
                </Stack.Toolbar.Menu>
                <Stack.Toolbar.Menu title="Sort By" icon="arrow.up.arrow.down">
                  {SORTS.map((sortBy) => (
                    <Stack.Toolbar.MenuAction key={sortBy} isOn={view.sortBy === sortBy} onPress={() => view.setSortBy(sortBy)}>
                      {SORT_NAMES[sortBy]}
                    </Stack.Toolbar.MenuAction>
                  ))}
                </Stack.Toolbar.Menu>
                <Stack.Toolbar.MenuAction icon="square.and.arrow.up" disabled={albums.length === 0} onPress={view.share}>
                  Share List…
                </Stack.Toolbar.MenuAction>
              </Stack.Toolbar.Menu>
              {ownList && (
                <Stack.Toolbar.Menu inline>
                  <Stack.Toolbar.MenuAction
                    onPress={() => promptListName((name) => viewRef.current.renameList(activeList, name), activeList)}
                  >
                    Rename List…
                  </Stack.Toolbar.MenuAction>
                  <Stack.Toolbar.MenuAction destructive onPress={removeList}>Delete List…</Stack.Toolbar.MenuAction>
                </Stack.Toolbar.Menu>
              )}
            </Stack.Toolbar.Menu>
          </Stack.Toolbar>
        </>
      )}
      {view.loading ? (
        <ActivityIndicator style={[styles.loading, { backgroundColor: palette.ground }]} />
      ) : empty ? (
        <ScrollView
          style={{ backgroundColor: palette.ground }}
          contentContainerStyle={styles.empty}
          contentInsetAdjustmentBehavior="scrollableAxes"
          alwaysBounceVertical={false}
        >
          {empty !== 'error' && <Crate />}
          <Text
            style={[styles.emptyTitle, { color: palette.text }]}
            dynamicTypeRamp="title2"
            accessibilityRole="header"
          >
            {EMPTY_TEXT[empty][0]}
          </Text>
          <Text style={[styles.emptyText, { color: palette.muted }]} dynamicTypeRamp="subheadline">
            {EMPTY_TEXT[empty][1]}
          </Text>
          {empty === 'none' && (
            <PillButton title="Scan" kind="filled" onPress={() => router.navigate('/scan')} style={styles.emptyButton} />
          )}
          {empty === 'filter' && (
            <PillButton title="Show All" kind="grey" onPress={() => view.setShow('all')} style={styles.emptyButton} />
          )}
        </ScrollView>
      ) : (
        <Animated.ScrollView
          key={activeList.id}
          ref={scrollRef}
          style={{ backgroundColor: palette.ground }}
          contentInsetAdjustmentBehavior="automatic"
          refreshControl={
            selection.active || lookupLoading ? undefined : (
              <RefreshControl refreshing={refreshing} onRefresh={view.refresh} />
            )
          }
        >
          <Sortable.Grid
            data={albums}
            renderItem={renderItem}
            keyExtractor={keyExtractor}
            columns={1}
            scrollableRef={scrollRef}
            customHandle
            dragActivationDelay={0}
            dragActivationDistance={0}
            // Only the handle starts a drag, so a fast pull must not count as a scroll
            dragActivationFailOffset={Infinity}
            sortEnabled={canSort}
            activeItemScale={1}
            activeItemOpacity={0.9}
            activeItemShadowOpacity={0.3}
            inactiveItemOpacity={1}
            onDragStart={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)}
            onDragEnd={({ fromIndex, toIndex }) => {
              if (fromIndex !== toIndex) view.reorder(fromIndex, toIndex);
            }}
          />
        </Animated.ScrollView>
      )}
      {/* The insets are only adjusted for a scroll view that comes first */}
      {selection.active && (
        <Stack.Toolbar placement="bottom">
          {trackers.length > 0 && (
            // With the names, the buttons don't fit and end up in an overflow menu
            <Stack.Toolbar.Button
              accessibilityLabel={`Search on ${names}`}
              disabled={nothingSelected || busy}
              onPress={() => view.search(selectedIds)}
            >
              Search
            </Stack.Toolbar.Button>
          )}
          <Stack.Toolbar.Spacer />
          <Stack.Toolbar.Menu disabled={nothingSelected}>
            <Stack.Toolbar.Label>Move</Stack.Toolbar.Label>
            {lists.filter((list) => list.id !== activeList.id).map((list) => (
              <Stack.Toolbar.MenuAction key={list.id} onPress={() => view.move(selectedIds, list.id)}>
                {list.name}
              </Stack.Toolbar.MenuAction>
            ))}
            <Stack.Toolbar.MenuAction onPress={() => moveToNewList(selectedIds)}>New List…</Stack.Toolbar.MenuAction>
          </Stack.Toolbar.Menu>
          <Stack.Toolbar.Button
            icon="trash"
            separateBackground
            tintColor={Color.ios.systemRed}
            accessibilityLabel="Delete"
            disabled={nothingSelected}
            onPress={() => removeReleases(selectedIds)}
          />
        </Stack.Toolbar>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
  },
  empty: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  emptyTitle: {
    marginTop: 14,
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '700',
    textAlign: 'center',
  },
  emptyText: {
    marginTop: 4,
    fontSize: 15,
    lineHeight: 20,
    textAlign: 'center',
  },
  emptyButton: {
    marginTop: 18,
  },
});
