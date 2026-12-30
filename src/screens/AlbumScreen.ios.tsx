import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Color, Stack, router, useLocalSearchParams } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import type { Album, TrackerEdition } from '../types';
import { useCollection } from '../context/CollectionContext';
import { useSettings } from '../context/SettingsContext';
import { useTrackerCheck } from '../context/TrackerCheckContext';
import { useChoosePressing } from '../hooks/useChoosePressing';
import { groupBarcode } from '../services/barcode';
import { carrierOf, formatLabel, isUnofficial, isPictureDisc, vinylColor } from '../services/format';
import { TRACKERS, configuredTrackers, trackerNames, trackerStatus, type TrackerId } from '../services/gazelle';
import { UNOFFICIAL_RULE_URL, discogsReleaseUrl, requestUrl, torrentUrl } from '../services/links';
import { albumListId, listNameError } from '../services/lists';
import { editionText, formatBounty, rowStatus, topRequest, trackerState } from '../services/status';
import { usePalette } from '../theme/palette';
import { monoText, rowText, useLargeType } from '../theme/type';
import FormatBox from '../components/FormatBox';
import Sleeve from '../components/Sleeve';
import StatusLine from '../components/StatusLine';
import { confirmDelete, notify, promptListName } from '../components/alerts';

const EDITIONS_SHOWN = 3;

export default function AlbumScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const palette = usePalette();
  const largeType = useLargeType();
  const { albums, lists, isLoading, removeAlbums, moveAlbums, createList } = useCollection();
  const { settings } = useSettings();
  const { refreshing, lookupLoading, checkingIds, checkingTrackers, lookup } = useTrackerCheck();
  const { loadingId, choose } = useChoosePressing(notify);

  const found = albums.find((a) => a.id === id);
  // Keeps the page filled while it slides away after a delete
  const shown = useRef(found);
  if (found) shown.current = found;
  const album = shown.current;

  const left = useRef(false);
  const missing = !found && !isLoading;
  useEffect(() => {
    if (missing && !left.current) {
      left.current = true;
      router.back();
    }
  }, [missing]);

  if (!album) return null;

  const trackers = configuredTrackers(settings);
  const busy = refreshing || lookupLoading;
  const format = formatLabel(album.format, album.formatQty);

  const check = () => {
    lookup([album], notify);
  };

  const move = (listId: string, name: string) => {
    moveAlbums([album.id], listId);
    notify(`Moved 1 release to ${name}`);
  };

  const moveToNewList = () => promptListName((name) => {
    const error = listNameError(name, lists);
    if (error) return error;
    const list = createList(name);
    move(list.id, list.name);
    return null;
  });

  const remove = () => confirmDelete('Delete Release', "This can't be undone.", () => {
    removeAlbums([album.id]);
    notify('Deleted 1 release');
  });

  return (
    <>
      <Stack.Screen options={{ title: '', headerBackButtonDisplayMode: 'minimal' }} />
      <Stack.Toolbar placement="right">
        <Stack.Toolbar.Menu icon="ellipsis" accessibilityLabel="More">
          <Stack.Toolbar.Menu title="Move to List…" icon="list.bullet">
            {lists.filter((list) => list.id !== albumListId(album)).map((list) => (
              <Stack.Toolbar.MenuAction key={list.id} onPress={() => move(list.id, list.name)}>
                {list.name}
              </Stack.Toolbar.MenuAction>
            ))}
            <Stack.Toolbar.MenuAction onPress={moveToNewList}>New List…</Stack.Toolbar.MenuAction>
          </Stack.Toolbar.Menu>
          {trackers.length > 0 && (
            <Stack.Toolbar.MenuAction icon="magnifyingglass" disabled={busy} onPress={check}>
              {`Search on ${trackerNames(trackers)}`}
            </Stack.Toolbar.MenuAction>
          )}
          <Stack.Toolbar.Menu inline>
            <Stack.Toolbar.MenuAction icon="trash" destructive onPress={remove}>Delete</Stack.Toolbar.MenuAction>
          </Stack.Toolbar.Menu>
        </Stack.Toolbar.Menu>
      </Stack.Toolbar>
      <ScrollView
        style={{ backgroundColor: palette.ground }}
        contentContainerStyle={styles.content}
        contentInsetAdjustmentBehavior="automatic"
      >
        <View style={[styles.head, largeType && styles.stacked]}>
          <Sleeve uri={album.thumb} carrier={carrierOf(album.format)} vinylColor={vinylColor(album.vinylText)} pictureDisc={isPictureDisc(album.format)} size={80} frog={settings.frogModeActive} />
          <View style={!largeType && styles.fill}>
            <Text
              style={[styles.title, { color: palette.text }]}
              dynamicTypeRamp="title2"
              accessibilityRole="header"
            >
              {album.title}
            </Text>
            <Text style={[styles.body, { color: palette.muted }]} dynamicTypeRamp="body">{album.artist}</Text>
            <View style={styles.year}>
              {!!album.year && (
                <Text style={[styles.subheadline, { color: palette.muted }]} dynamicTypeRamp="subheadline">
                  {album.year}
                </Text>
              )}
              {!!format && <FormatBox label={format} />}
            </View>
            {album.format.length > 0 && (
              <Text style={[styles.footnote, { color: palette.quiet }]} dynamicTypeRamp="footnote">
                {album.format.join(', ')}
              </Text>
            )}
          </View>
        </View>
        <Row title="Catalog #" value={album.catalogNumber} mono url={discogsReleaseUrl(album.discogsId)} />
        {!!album.barcode && <Row title="Barcode" value={groupBarcode(album.barcode)} mono />}
        {album.genre.length > 0 && <Row title="Genre" value={album.genre.join(', ')} />}
        {trackers.map((tracker) => (
          <TrackerSection
            key={tracker}
            tracker={tracker}
            album={album}
            checking={checkingIds.has(album.id) && checkingTrackers.includes(tracker)}
            busy={busy}
            onCheck={check}
          />
        ))}
        {(album.pressingConfirmed === false || isUnofficial(album.format)) && (
          <View style={styles.section}>
            {album.pressingConfirmed === false && (
              <Row
                title="Pressing Not Confirmed"
                action="Choose Pressing"
                loading={loadingId === album.id}
                disabled={busy || loadingId === album.id}
                onPress={() => choose(album)}
              />
            )}
            {isUnofficial(album.format) && (
              trackers.includes('red')
                ? <Row title="Unofficial Release" value="Rule 2.1.16.3" url={UNOFFICIAL_RULE_URL} />
                : <Row title="Unofficial Release" />
            )}
          </View>
        )}
      </ScrollView>
    </>
  );
}

interface RowProps {
  title: string;
  value?: string;
  mono?: boolean;
  note?: string;
  action?: string;
  tint?: boolean;
  inset?: boolean;
  loading?: boolean;
  disabled?: boolean;
  url?: string;
  onPress?: () => void;
}

function Row({ title, value, mono, note, action, tint, inset, loading, disabled, url, onPress }: RowProps) {
  const palette = usePalette();
  const actionColor = disabled ? palette.faint : palette.accentText;
  const rowStyle = [styles.row, inset && styles.inset];
  const content = (
    <>
      <View style={styles.rowTitle}>
        <Text style={[styles.body, { color: tint ? actionColor : palette.text }]} dynamicTypeRamp="body">{title}</Text>
        {!!note && (
          <Text style={[styles.footnote, { color: palette.quiet }]} dynamicTypeRamp="footnote">{note}</Text>
        )}
      </View>
      {!!value && (
        <Text
          style={[styles.subheadline, styles.value, mono && monoText, { color: palette.muted }]}
          dynamicTypeRamp="subheadline"
        >
          {value}
        </Text>
      )}
      {loading ? <ActivityIndicator /> : !!action && (
        <Text style={[styles.body, styles.value, { color: actionColor }]} dynamicTypeRamp="body">{action}</Text>
      )}
      {!!url && <SymbolView name="arrow.up.right" size={18} tintColor={palette.accentText} />}
      <View style={[styles.line, inset && styles.insetLine]} />
    </>
  );

  if (!url && !onPress) return <View style={rowStyle}>{content}</View>;
  return (
    <Pressable
      onPress={url ? () => { Linking.openURL(url); } : onPress}
      disabled={disabled}
      accessibilityRole={url ? 'link' : 'button'}
      accessibilityState={{ disabled, busy: loading }}
      style={({ pressed }) => [rowStyle, pressed && styles.pressed]}
    >
      {content}
    </Pressable>
  );
}

interface SectionProps {
  tracker: TrackerId;
  album: Album;
  checking: boolean;
  busy: boolean;
  onCheck: () => void;
}

function TrackerSection({ tracker, album, checking, busy, onCheck }: SectionProps) {
  const palette = usePalette();
  const { name } = TRACKERS[tracker];
  const status = trackerStatus(album, tracker);
  const state = trackerState(status, checking);
  const url = status && torrentUrl(tracker, status);
  const request = topRequest(status?.requests);

  return (
    <View style={styles.section}>
      <Text style={[styles.heading, { color: palette.text }]} dynamicTypeRamp="title3" accessibilityRole="header">
        {name}
      </Text>
      <View style={styles.status}>
        <StatusLine status={rowStatus([[tracker, state]], status?.requests ?? [])} wrap />
        {!!status?.reported?.length && (
          <Text style={[styles.footnote, { color: palette.quiet }]} dynamicTypeRamp="footnote">
            {status.reported.join(', ')}
          </Text>
        )}
        <View style={styles.line} />
      </View>
      {!!url && <Row title={`Open on ${name}`} url={url} />}
      {request && (
        <Row
          title="Request"
          note={request.formatList}
          value={request.bounty > 0 ? formatBounty(request.bounty) : undefined}
          url={requestUrl(tracker, request.requestId)}
        />
      )}
      {state === 'unk' && <Row title="Check Now" tint disabled={busy} onPress={onCheck} />}
      {!!status?.otherEditionCount && (
        <OtherEditions name={name} count={status.otherEditionCount} editions={status.editions ?? []} url={url} />
      )}
    </View>
  );
}

interface EditionsProps {
  name: string;
  count: number;
  editions: TrackerEdition[];
  url?: string | null;
}

function OtherEditions({ name, count, editions, url }: EditionsProps) {
  const palette = usePalette();
  const [open, setOpen] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const title = `${count} other edition${count !== 1 ? 's' : ''}`;
  const muted = [styles.body, { color: palette.muted }];

  // Statuses saved before the editions were kept only have the count
  if (editions.length === 0) {
    return url ? <Row title={title} url={url} /> : (
      <View style={styles.row}>
        <Text style={muted} dynamicTypeRamp="body">{title}</Text>
      </View>
    );
  }

  const shown = showAll ? editions : editions.slice(0, EDITIONS_SHOWN);
  const rest = count - editions.length;
  const more = `${rest} more on ${name}`;

  return (
    <>
      <Pressable
        onPress={() => setOpen(!open)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      >
        <SymbolView name="opticaldisc" size={22} tintColor={palette.muted} />
        <Text style={[styles.body, styles.fill, { color: palette.text }]} dynamicTypeRamp="body">{title}</Text>
        <SymbolView
          name={open ? 'chevron.up' : 'chevron.down'}
          size={14}
          weight="semibold"
          tintColor={palette.accentText}
        />
      </Pressable>
      {open && (
        <>
          {shown.map((edition, index) => {
            const { head, catalog, media, formats } = editionText(edition);
            return (
              <View key={index} style={styles.edition}>
                <View style={styles.editionHead}>
                  <Text style={[styles.subheadline, { color: palette.text }]} dynamicTypeRamp="subheadline">{head}</Text>
                  {!!catalog && (
                    <Text style={[rowText, monoText, { color: palette.quiet }]} dynamicTypeRamp="footnote">
                      {catalog}
                    </Text>
                  )}
                </View>
                <View style={styles.editionFormats}>
                  <FormatBox label={media} />
                  <Text style={[styles.footnote, styles.shrink, { color: palette.quiet }]} dynamicTypeRamp="footnote">
                    {formats}
                  </Text>
                </View>
              </View>
            );
          })}
          {shown.length < editions.length ? (
            <Row title={`Show All ${editions.length}`} tint inset onPress={() => setShowAll(true)} />
          ) : rest > 0 && (
            url ? <Row title={more} inset url={url} /> : (
              <View style={[styles.row, styles.inset]}>
                <Text style={muted} dynamicTypeRamp="body">{more}</Text>
              </View>
            )
          )}
        </>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: 16,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  stacked: {
    flexDirection: 'column',
    rowGap: 12,
  },
  fill: {
    flex: 1,
  },
  shrink: {
    flexShrink: 1,
  },
  title: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '700',
  },
  body: {
    fontSize: 17,
    lineHeight: 22,
  },
  subheadline: {
    fontSize: 15,
    lineHeight: 20,
  },
  footnote: {
    fontSize: 13,
    lineHeight: 18,
  },
  year: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 6,
    marginTop: 3,
    marginBottom: 1,
  },
  row: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 12,
    paddingVertical: 6,
    paddingHorizontal: 16,
  },
  inset: {
    paddingLeft: 50,
  },
  pressed: {
    backgroundColor: Color.ios.systemGray5,
  },
  rowTitle: {
    flexGrow: 1,
    flexShrink: 1,
  },
  value: {
    flexShrink: 1,
    textAlign: 'right',
  },
  line: {
    position: 'absolute',
    left: 16,
    right: 0,
    bottom: 0,
    height: StyleSheet.hairlineWidth,
    backgroundColor: Color.ios.separator,
  },
  insetLine: {
    left: 50,
  },
  section: {
    marginTop: 16,
  },
  heading: {
    paddingTop: 6,
    paddingHorizontal: 16,
    fontSize: 20,
    lineHeight: 25,
    fontWeight: '700',
  },
  status: {
    minHeight: 44,
    justifyContent: 'center',
    paddingVertical: 6,
    paddingHorizontal: 16,
  },
  edition: {
    minHeight: 46,
    justifyContent: 'center',
    rowGap: 1,
    paddingLeft: 50,
    paddingRight: 16,
  },
  editionHead: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: 4,
  },
  editionFormats: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 6,
  },
});
