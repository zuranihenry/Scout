import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Color, Link } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import Sortable from 'react-native-sortables';
import type { Album } from '../types';
import type { RowStatus } from '../services/status';
import { carrierOf, formatLabel, formatSpoken, isPictureDisc, vinylColor } from '../services/format';
import { usePalette } from '../theme/palette';
import { monoText, rowText, useLargeType } from '../theme/type';
import FormatBox from './FormatBox';
import Sleeve, { sleeveWidth } from './Sleeve';
import StatusLine from './StatusLine';

const TEXT_EDGE = 16 + sleeveWidth(56);
const CHECK_WIDTH = 34;

export interface AlbumRowProps {
  album: Album;
  status: RowStatus;
  catalog: boolean;
  frog: boolean;
  first: boolean;
  selecting: boolean;
  selected: boolean;
  onPress: (album: Album) => void;
  onMove?: (album: Album, by: number) => void;  // Set while the list can be sorted
  menu: (album: Album) => React.ReactElement;  // The Link.Menu for a long press
}

function Row({ album, status, catalog, frog, first, selecting, selected, onPress, onMove, menu }: AlbumRowProps) {
  const palette = usePalette();
  const largeType = useLargeType();
  const lines = largeType ? undefined : 1;
  const format = formatLabel(album.format, album.formatQty);

  const label = [album.title, album.artist, formatSpoken(album.format), catalog && album.catalogNumber, status.spoken]
    .filter(Boolean)
    .join(', ');

  const content = ({ pressed }: { pressed: boolean }) => (
    <View style={[styles.row, selected && styles.selected, pressed && styles.pressed]}>
      <View style={styles.main}>
        {selecting && (
          <View style={styles.check}>
            {selected ? (
              <SymbolView
                name="checkmark.circle.fill"
                size={22}
                type="palette"
                colors={[palette.onSolid, palette.solid]}
              />
            ) : (
              <SymbolView name="circle" size={22} tintColor={palette.faint} />
            )}
          </View>
        )}
        <Sleeve uri={album.thumb} carrier={carrierOf(album.format)} vinylColor={vinylColor(album.vinylText)} pictureDisc={isPictureDisc(album.format)} size={56} frog={frog} />
        <View style={styles.text}>
          <View style={styles.names}>
            <Text style={[styles.title, { color: palette.text }]} numberOfLines={lines} dynamicTypeRamp="headline">
              {album.title}
            </Text>
            <View style={[styles.artistLine, largeType && styles.wrapping]}>
              <Text
                style={[styles.artist, styles.shrink, { color: palette.quiet }]}
                numberOfLines={lines}
                dynamicTypeRamp="subheadline"
              >
                {album.artist}
              </Text>
              {!!format && <FormatBox label={format} />}
              {catalog && !!album.catalogNumber && (
                <Text
                  style={[rowText, monoText, styles.shrink, { color: palette.quiet }]}
                  numberOfLines={lines}
                  dynamicTypeRamp="footnote"
                >
                  {album.catalogNumber}
                </Text>
              )}
            </View>
          </View>
          {!largeType && <StatusLine status={status} card={selected} />}
        </View>
      </View>
      {largeType && <StatusLine status={status} card={selected} />}
      {!selecting && (
        <View style={styles.chevron}>
          <SymbolView name="chevron.right" size={14} weight="semibold" tintColor={palette.faint} />
        </View>
      )}
    </View>
  );

  return (
    <View style={{ backgroundColor: palette.ground }}>
      {selecting ? (
        <Pressable
          onPress={() => onPress(album)}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: selected }}
          accessibilityLabel={label}
          accessibilityActions={onMove && [{ name: 'up', label: 'Move up' }, { name: 'down', label: 'Move down' }]}
          onAccessibilityAction={onMove && ((e) => onMove(album, e.nativeEvent.actionName === 'up' ? -1 : 1))}
        >
          {content}
        </Pressable>
      ) : (
        <Link href={{ pathname: '/album/[id]', params: { id: album.id } }} asChild>
          <Link.Trigger>
            {/* The link drops a style function, so the pressed color is set on the content */}
            <Pressable role="button" accessibilityLabel={label} style={{ backgroundColor: palette.ground }}>
              {content}
            </Pressable>
          </Link.Trigger>
          {menu(album)}
        </Link>
      )}
      {!first && (
        <View pointerEvents="none" style={[styles.line, { left: TEXT_EDGE + (selecting ? CHECK_WIDTH : 0) }]} />
      )}
      {onMove && (
        <Sortable.Handle style={styles.handle}>
          <SymbolView name="line.3.horizontal" size={22} tintColor={palette.faint} />
        </Sortable.Handle>
      )}
    </View>
  );
}

// The callbacks aren't compared, so they have to work when they are old
export const AlbumRow = React.memo(Row, (prev, next) => (
  prev.album === next.album &&
  prev.status.key === next.status.key &&
  prev.status.spoken === next.status.spoken &&
  prev.catalog === next.catalog &&
  prev.frog === next.frog &&
  prev.first === next.first &&
  prev.selecting === next.selecting &&
  prev.selected === next.selected &&
  !prev.onMove === !next.onMove &&
  prev.menu === next.menu
));

const styles = StyleSheet.create({
  row: {
    minHeight: 84,
    justifyContent: 'center',
    rowGap: 2,
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  selected: {
    backgroundColor: Color.ios.quaternarySystemFill,
  },
  pressed: {
    backgroundColor: Color.ios.systemGray5,
  },
  main: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  check: {
    width: CHECK_WIDTH,
  },
  text: {
    flex: 1,
    minWidth: 0,
    rowGap: 2,
  },
  // Clear of the chevron and the handle, which the status line runs under
  names: {
    marginRight: 26,
  },
  title: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '600',
  },
  artistLine: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 6,
  },
  artist: {
    fontSize: 15,
    lineHeight: 20,
  },
  wrapping: {
    flexWrap: 'wrap',
  },
  shrink: {
    flexShrink: 1,
  },
  chevron: {
    position: 'absolute',
    top: 35,
    right: 16,
  },
  line: {
    position: 'absolute',
    top: 0,
    right: 0,
    height: StyleSheet.hairlineWidth,
    backgroundColor: Color.ios.separator,
  },
  handle: {
    position: 'absolute',
    top: 20,
    right: 0,
    height: 44,
    paddingLeft: 10,
    paddingRight: 16,
    justifyContent: 'center',
  },
});
