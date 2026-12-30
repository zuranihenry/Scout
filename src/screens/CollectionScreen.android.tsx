import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BackHandler, RefreshControl, ScrollView, StyleSheet, Text as PlainText, View } from 'react-native';
import { ActivityIndicator, Appbar, Button, Chip, Divider, Menu, Snackbar, Text, useTheme } from 'react-native-paper';
import Animated, { useAnimatedRef } from 'react-native-reanimated';
import Sortable from 'react-native-sortables';
import type { SortableGridRenderItem } from 'react-native-sortables';
import * as Haptics from 'expo-haptics';
import { router, useIsFocused } from 'expo-router';
import type { Album, AlbumList } from '../types';
import type { AppTheme } from '../theme';
import { useRedError } from '../context/RedErrorContext';
import { useSettings } from '../context/SettingsContext';
import { useChoosePressing } from '../hooks/useChoosePressing';
import { useCollectionView } from '../hooks/useCollectionView';
import { useNotice } from '../hooks/useNotice';
import { DEFAULT_LIST_ID } from '../services/lists';
import { TRACKERS, trackerNames } from '../services/gazelle';
import { AlbumRow } from '../components/AlbumRow.android';
import AlbumDetails from '../components/AlbumDetails';
import ConfirmDialog from '../components/ConfirmDialog';
import Crate from '../components/Crate';
import KeyNotice from '../components/KeyNotice';
import ListNameDialog from '../components/ListNameDialog';
import { ListIcon } from '../components/icons';
import { SHOWS, SORTS, type Show, type SortBy } from '../services/view';

const EMPTY_TEXT = {
  none: ['No releases yet', 'Scan a barcode to add your first release.'],
  list: ['No releases in this list', 'Move releases here from Collection, or scan into this list.'],
  error: ["Couldn't load your collection", "Restart the app to try again. New scans won't be saved until it loads."],
  filter: ['Nothing to show', 'No release in this list matches the filter.'],
};

const SHOW_NAMES: Record<Show, string> = { all: 'All releases', todo: 'Needs work', missing: 'Missing', request: 'With request' };
const SORT_NAMES: Record<SortBy, string> = { added: 'Sort by date added', bounty: 'Sort by bounty', artist: 'Sort by artist' };

// Keeps the titles in one column with the checked entry
const BLANK_ICON = () => null;

function positionOf(index: number, count: number) {
  if (count === 1) return 'only';
  if (index === 0) return 'first';
  return index === count - 1 ? 'last' : 'middle';
}

export default function CollectionScreen() {
  const focused = useIsFocused();
  const { colors } = useTheme<AppTheme>();
  const { settings } = useSettings();
  const { notice: keyNotice, retryNotice } = useRedError();
  const { notice, notify, clear } = useNotice();
  const view = useCollectionView(notify);
  const { albums, lists, activeList, trackers, status, duplicates, empty, selection, check, canSort } = view;
  const { refreshing, lookupLoading, checkingIds, checkingTrackers, lookup } = check;
  const { loadingId, choose } = useChoosePressing(notify);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [scrolled, setScrolled] = useState(false);
  const [openMenu, setOpenMenu] = useState<string | null>(null);  // "more", "move" or the id of a list
  const [nameDialog, setNameDialog] = useState<{ visible: boolean; list?: AlbumList; moving?: boolean }>({ visible: false });
  const [confirm, setConfirm] = useState<{ visible: boolean; title: string; message?: string; onConfirm: () => void }>(
    { visible: false, title: '', onConfirm: () => {} },
  );
  const scrollRef = useAnimatedRef<Animated.ScrollView>();
  // Keeps the text in place while the snackbar fades out
  const shownNotice = useRef(notice);
  if (notice) shownNotice.current = notice;

  const busy = refreshing || lookupLoading;
  const names = trackerNames(trackers);
  const locked = selection.active || refreshing;

  useEffect(() => {
    setExpandedIds(new Set());
    setScrolled(false);
  }, [activeList.id]);

  // On another tab the back button belongs to the navigation, and an open dialog closes itself
  const dialogOpen = confirm.visible || nameDialog.visible;
  useEffect(() => {
    if (!focused || dialogOpen) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      // Paper closes an open menu on back but doesn't consume the press
      if (openMenu) setOpenMenu(null);
      else if (selection.active) selection.exit();
      else if (expandedIds.size > 0) setExpandedIds(new Set());
      else return false;
      return true;
    });
    return () => sub.remove();
  }, [focused, dialogOpen, openMenu, selection.active, selection.exit, expandedIds]);

  // Rows can keep old callbacks, so these read the view from a ref
  const viewRef = useRef(view);
  viewRef.current = view;

  const handlePress = useCallback((album: Album) => {
    if (viewRef.current.selection.active) {
      viewRef.current.selection.toggle(album.id);
      return;
    }
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (!next.delete(album.id)) next.add(album.id);
      return next;
    });
  }, []);

  const handleLongPress = useCallback((album: Album) => viewRef.current.selection.enter(album.id), []);

  const handleMove = useCallback((album: Album, by: number) => {
    const from = viewRef.current.albums.findIndex((a) => a.id === album.id);
    viewRef.current.reorder(from, from + by);
  }, []);

  const renderItem = useCallback<SortableGridRenderItem<Album>>(
    ({ item, index }) => (
      <AlbumRow
        album={item}
        status={status.get(item.id)!}
        catalog={duplicates.has(item.id)}
        frog={settings.frogModeActive}
        selecting={selection.active}
        selected={selection.ids.has(item.id)}
        position={positionOf(index, albums.length)}
        expanded={expandedIds.has(item.id)}
        onPress={handlePress}
        onLongPress={handleLongPress}
        onMove={canSort ? handleMove : undefined}
      >
        {expandedIds.has(item.id) && (
          <AlbumDetails
            album={item}
            trackers={trackers}
            checking={checkingIds.has(item.id) ? checkingTrackers : []}
            busy={busy || selection.active}
            choosing={loadingId === item.id}
            onChoosePressing={choose}
            onCheck={(album) => lookup([album], notify)}
          />
        )}
      </AlbumRow>
    ),
    [
      status, duplicates, settings.frogModeActive, selection.active, selection.ids, albums.length, expandedIds, canSort,
      trackers, checkingIds, checkingTrackers, busy, loadingId, handlePress, handleLongPress, handleMove, choose, lookup, notify,
    ],
  );

  const keyExtractor = useCallback((item: Album) => item.id, []);

  const closeMenu = () => setOpenMenu(null);
  const fromMenu = (action: () => void) => () => {
    setOpenMenu(null);
    action();
  };

  const confirmDelete = () => {
    const ids = [...selection.ids];
    const title = ids.length === 1 ? `“${albums.find((a) => a.id === ids[0])?.title}”` : `${ids.length} releases`;
    setConfirm({
      visible: true,
      title: `Delete ${title}?`,
      message: "This can't be undone.",
      onConfirm: () => view.remove(ids),
    });
  };

  const confirmDeleteList = (list: AlbumList) => {
    const count = view.listCounts[list.id] ?? 0;
    let message: string | undefined;
    if (count === 1) message = 'Its 1 release moves to Collection.';
    else if (count > 1) message = `Its ${count} releases move to Collection.`;
    setConfirm({ visible: true, title: `Delete “${list.name}”?`, message, onConfirm: () => view.removeList(list) });
  };

  const closeConfirm = () => setConfirm((prev) => ({ ...prev, visible: false }));
  const closeNameDialog = () => setNameDialog((prev) => ({ ...prev, visible: false }));

  const submitName = (name: string) => {
    closeNameDialog();
    if (nameDialog.list) {
      view.renameList(nameDialog.list, name);
      return;
    }
    const list = view.addList(name);
    if (typeof list === 'string') return;
    if (nameDialog.moving) view.move([...selection.ids], list.id);
    else view.selectList(list.id);
  };

  const listIcon = useCallback(
    ({ size }: { size: number }) => <ListIcon size={size} color={colors.onSurfaceVariant} strokeWidth={2} />,
    [colors.onSurfaceVariant]
  );

  return (
    <View style={[styles.screen, { backgroundColor: colors.surface }]}>
      {selection.active ? (
        <Appbar.Header mode="small" elevated style={styles.header}>
          <Appbar.Action
            icon="close"
            color={colors.onSurface}
            accessibilityLabel="Cancel selection"
            onPress={selection.exit}
          />
          <Appbar.Content title={`${selection.count} selected`} />
          <Menu
            visible={openMenu === 'move'}
            onDismiss={closeMenu}
            anchorPosition="bottom"
            statusBarHeight={0}
            contentStyle={styles.menu}
            anchor={
              <Appbar.Action
                icon={listIcon}
                accessibilityLabel="Move to another list"
                onPress={() => setOpenMenu('move')}
              />
            }
          >
            {lists.filter((list) => list.id !== activeList.id).map((list) => (
              <Menu.Item
                key={list.id}
                title={list.name}
                onPress={fromMenu(() => view.move([...selection.ids], list.id))}
              />
            ))}
            <Menu.Item
              leadingIcon="plus"
              title="New list"
              onPress={fromMenu(() => setNameDialog({ visible: true, moving: true }))}
            />
          </Menu>
          <Appbar.Action icon="trash-can-outline" accessibilityLabel="Delete" onPress={confirmDelete} />
          <Menu
            visible={openMenu === 'more'}
            onDismiss={closeMenu}
            anchorPosition="bottom"
            statusBarHeight={0}
            contentStyle={styles.menu}
            anchor={<Appbar.Action icon="dots-vertical" accessibilityLabel="More" onPress={() => setOpenMenu('more')} />}
          >
            {trackers.length > 0 && (
              <Menu.Item
                leadingIcon="magnify"
                title={`Search on ${names}`}
                disabled={busy}
                onPress={fromMenu(() => view.search([...selection.ids]))}
              />
            )}
            <Menu.Item leadingIcon="check-circle-outline" title="Select all" onPress={fromMenu(selection.selectAll)} />
          </Menu>
        </Appbar.Header>
      ) : (
        <Appbar.Header mode="small" elevated={scrolled && !empty} style={styles.header}>
          <Appbar.Content title="Collection" />
          <Menu
            visible={openMenu === 'view'}
            onDismiss={closeMenu}
            anchorPosition="bottom"
            statusBarHeight={0}
            contentStyle={styles.menu}
            anchor={
              <Appbar.Action
                icon="filter-variant"
                accessibilityLabel="Filter and sort"
                color={view.show !== 'all' || view.sortBy !== 'added' ? colors.primary : undefined}
                disabled={view.loadError || view.listSize === 0 || refreshing}
                onPress={() => setOpenMenu('view')}
              />
            }
          >
            {SHOWS.map((show) => (
              <Menu.Item
                key={show}
                leadingIcon={view.show === show ? 'check' : BLANK_ICON}
                title={SHOW_NAMES[show]}
                onPress={fromMenu(() => view.setShow(show))}
              />
            ))}
            <Divider />
            {SORTS.map((sortBy) => (
              <Menu.Item
                key={sortBy}
                leadingIcon={view.sortBy === sortBy ? 'check' : BLANK_ICON}
                title={SORT_NAMES[sortBy]}
                onPress={fromMenu(() => view.setSortBy(sortBy))}
              />
            ))}
          </Menu>
          <Menu
            visible={openMenu === 'more'}
            onDismiss={closeMenu}
            anchorPosition="bottom"
            statusBarHeight={0}
            contentStyle={styles.menu}
            anchor={
              <Appbar.Action
                icon="dots-vertical"
                accessibilityLabel="More"
                disabled={view.loadError || view.listSize === 0 || refreshing}
                onPress={() => setOpenMenu('more')}
              />
            }
          >
            <Menu.Item title="Refresh status" disabled={lookupLoading} onPress={fromMenu(view.refresh)} />
            {trackers.map((tracker) => (
              <Menu.Item
                key={tracker}
                title={`Select missing on ${TRACKERS[tracker].name}`}
                onPress={fromMenu(() => view.selectMissing(tracker))}
              />
            ))}
            {trackers.length > 0 && (
              <Menu.Item title="Select not checked" onPress={fromMenu(view.selectUnchecked)} />
            )}
            <Menu.Item title="Share list" disabled={albums.length === 0} onPress={fromMenu(view.share)} />
          </Menu>
        </Appbar.Header>
      )}
      {!view.loading && empty !== 'none' && empty !== 'error' && (
        <View style={locked && styles.locked} pointerEvents={locked ? 'none' : 'auto'}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            {lists.map((list) => {
              const active = list.id === activeList.id;
              return (
                <Menu
                  key={list.id}
                  visible={openMenu === list.id}
                  onDismiss={closeMenu}
                  anchorPosition="bottom"
                  statusBarHeight={0}
                  contentStyle={styles.menu}
                  anchor={
                    <Chip
                      mode={active ? 'flat' : 'outlined'}
                      selected={active}
                      icon={active ? undefined : listIcon}
                      onPress={() => view.selectList(list.id)}
                      onLongPress={list.id === DEFAULT_LIST_ID ? undefined : () => setOpenMenu(list.id)}
                      style={active ? styles.activeChip : [styles.chip, { borderColor: colors.outlineVariant }]}
                    >
                      {list.name} <PlainText style={[styles.count, { color: colors.onSurfaceVariant }]}>{view.listCounts[list.id] ?? 0}</PlainText>
                    </Chip>
                  }
                >
                  <Menu.Item title="Rename" onPress={fromMenu(() => setNameDialog({ visible: true, list }))} />
                  <Menu.Item title="Delete" onPress={fromMenu(() => confirmDeleteList(list))} />
                </Menu>
              );
            })}
            <Chip
              icon="plus"
              mode="outlined"
              onPress={() => setNameDialog({ visible: true })}
              style={[styles.chip, { borderColor: colors.outlineVariant }]}
            >
              New list
            </Chip>
          </ScrollView>
        </View>
      )}
      {keyNotice && (
        <KeyNotice notice={keyNotice} onRetry={retryNotice} onSettings={() => router.dismissTo('/settings')} />
      )}
      {view.loading ? (
        <ActivityIndicator style={styles.loading} />
      ) : empty ? (
        <ScrollView contentContainerStyle={styles.empty}>
          {empty !== 'error' && <Crate />}
          <Text variant="titleLarge" style={styles.emptyTitle}>{EMPTY_TEXT[empty][0]}</Text>
          <Text variant="bodyMedium" style={[styles.emptyText, { color: colors.onSurfaceVariant }]}>
            {EMPTY_TEXT[empty][1]}
          </Text>
          {empty === 'none' && (
            <Button
              mode="contained"
              icon="barcode-scan"
              onPress={() => router.navigate('/scan')}
              style={styles.emptyButton}
            >
              Scan
            </Button>
          )}
          {empty === 'filter' && (
            <Button mode="contained-tonal" onPress={() => view.setShow('all')} style={styles.emptyButton}>
              Show all
            </Button>
          )}
        </ScrollView>
      ) : (
        <Animated.ScrollView
          key={activeList.id}
          ref={scrollRef}
          contentContainerStyle={styles.list}
          onScroll={(e) => setScrolled(e.nativeEvent.contentOffset.y > 0)}
          scrollEventThrottle={16}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={view.refresh}
              enabled={!selection.active && !lookupLoading}
              colors={[colors.primary]}
              progressBackgroundColor={colors.surfaceContainerHigh}
            />
          }
        >
          <Sortable.Grid
            data={albums}
            renderItem={renderItem}
            keyExtractor={keyExtractor}
            columns={1}
            rowGap={2}
            scrollableRef={scrollRef}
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
      <ConfirmDialog
        visible={confirm.visible}
        title={confirm.title}
        message={confirm.message}
        confirmLabel="Delete"
        onConfirm={() => {
          closeConfirm();
          confirm.onConfirm();
        }}
        onDismiss={closeConfirm}
      />
      <ListNameDialog
        visible={nameDialog.visible}
        list={nameDialog.list}
        onSubmit={submitName}
        onDismiss={closeNameDialog}
      />
      <Snackbar
        key={shownNotice.current?.key}
        visible={!!notice}
        onDismiss={clear}
        duration={shownNotice.current?.duration ?? 2000}
        action={shownNotice.current?.action}
        wrapperStyle={styles.snackbar}
      >
        {shownNotice.current?.text}
      </Snackbar>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  header: {
    zIndex: 1,
  },
  menu: {
    borderRadius: 16,
  },
  locked: {
    opacity: 0.38,
  },
  chips: {
    minHeight: 48,
    alignItems: 'center',
    paddingHorizontal: 16,
    columnGap: 8,
  },
  chip: {
    borderRadius: 12,
  },
  activeChip: {
    borderRadius: 16,
  },
  count: {
    fontFamily: 'sans-serif',
    fontWeight: '400',
  },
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
    marginTop: 20,
    textAlign: 'center',
  },
  emptyText: {
    marginTop: 8,
    textAlign: 'center',
  },
  emptyButton: {
    marginTop: 24,
  },
  list: {
    paddingTop: 8,
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  snackbar: {
    paddingBottom: 0,
  },
});
