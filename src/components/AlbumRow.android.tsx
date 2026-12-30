import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Divider, IconButton, Text, TouchableRipple, useTheme } from 'react-native-paper';
import type { Album } from '../types';
import type { AppTheme } from '../theme';
import type { RowStatus } from '../services/status';
import { carrierOf, formatLabel, formatSpoken, isPictureDisc, vinylColor } from '../services/format';
import { monoText, rowText, useLargeType } from '../theme/type';
import FormatBox from './FormatBox';
import { groupCorners } from './ListGroup';
import Sleeve from './Sleeve';
import StatusLine from './StatusLine';

export interface AlbumRowProps {
  album: Album;
  status: RowStatus;
  catalog: boolean;
  frog: boolean;
  selecting: boolean;
  selected: boolean;
  position: 'first' | 'middle' | 'last' | 'only';
  expanded: boolean;
  onPress: (album: Album) => void;
  onLongPress: (album: Album) => void;
  onMove?: (album: Album, by: number) => void;  // Set while the list can be sorted
  children?: React.ReactNode;
}

function Row({
  album,
  status,
  catalog,
  frog,
  selecting,
  selected,
  position,
  expanded,
  onPress,
  onLongPress,
  onMove,
  children,
}: AlbumRowProps) {
  const { dark, colors } = useTheme<AppTheme>();
  const largeType = useLargeType();
  const lines = largeType ? undefined : 1;
  const edge = selected && dark ? colors.onSurfaceVariant : undefined;
  const format = formatLabel(album.format, album.formatQty);
  const press = () => onPress(album);

  const label = [album.title, album.artist, formatSpoken(album.format), catalog && album.catalogNumber, status.spoken]
    .filter(Boolean)
    .join(', ');

  return (
    <View
      style={[
        styles.entry,
        groupCorners(position),
        { backgroundColor: selected ? colors.secondaryContainer : colors.surfaceContainer },
      ]}
    >
      <TouchableRipple
        onPress={press}
        onLongPress={() => { if (!selecting) onLongPress(album); }}
        delayLongPress={400}
        accessibilityRole={selecting ? 'checkbox' : 'button'}
        accessibilityState={selecting ? { checked: selected } : { expanded }}
        accessibilityLabel={label}
        accessibilityActions={onMove && [{ name: 'up', label: 'Move up' }, { name: 'down', label: 'Move down' }]}
        onAccessibilityAction={onMove && ((e) => onMove(album, e.nativeEvent.actionName === 'up' ? -1 : 1))}
      >
        <View style={styles.head}>
          <View style={styles.main}>
            <Sleeve uri={album.thumb} carrier={carrierOf(album.format)} vinylColor={vinylColor(album.vinylText)} pictureDisc={isPictureDisc(album.format)} size={56} frog={frog} edge={edge} />
            <View style={styles.text}>
              <View style={styles.names}>
                <Text
                  variant="titleMedium"
                  numberOfLines={lines}
                  style={selected && { color: colors.onSecondaryContainer }}
                >
                  {album.title}
                </Text>
                <View style={[styles.artist, largeType && styles.wrapping]}>
                  <Text
                    variant="bodyMedium"
                    numberOfLines={lines}
                    style={[styles.shrink, { color: selected ? colors.onSecondaryContainer : colors.onSurfaceVariant }]}
                  >
                    {album.artist}
                  </Text>
                  {!!format && <FormatBox label={format} edge={edge} />}
                  {catalog && !!album.catalogNumber && (
                    <Text
                      numberOfLines={lines}
                      style={[rowText, monoText, styles.shrink, { color: colors.onSurfaceVariant }]}
                    >
                      {album.catalogNumber}
                    </Text>
                  )}
                </View>
              </View>
              {!largeType && <StatusLine status={status} />}
            </View>
          </View>
          {largeType && <StatusLine status={status} />}
          <View style={styles.button} importantForAccessibility="no-hide-descendants">
            {selecting ? (
              <IconButton
                icon={selected ? 'checkbox-marked' : 'checkbox-blank-outline'}
                iconColor={selected ? colors.primary : colors.onSurfaceVariant}
                onPress={press}
                style={styles.icon}
              />
            ) : (
              <IconButton icon={expanded ? 'chevron-up' : 'chevron-down'} onPress={press} style={styles.icon} />
            )}
          </View>
        </View>
      </TouchableRipple>
      {expanded && (
        <>
          <Divider style={styles.divider} />
          {children}
        </>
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
  prev.selecting === next.selecting &&
  prev.selected === next.selected &&
  prev.position === next.position &&
  prev.expanded === next.expanded &&
  !prev.onMove === !next.onMove &&
  prev.children === next.children
));

const styles = StyleSheet.create({
  entry: {
    overflow: 'hidden',
  },
  head: {
    minHeight: 88,
    justifyContent: 'center',
    rowGap: 2,
    paddingVertical: 11,
    paddingHorizontal: 16,
  },
  main: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  text: {
    flex: 1,
    minWidth: 0,
    rowGap: 2,
  },
  // Clear of the button, which the status line runs under
  names: {
    marginRight: 36,
  },
  artist: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 6,
  },
  wrapping: {
    flexWrap: 'wrap',
  },
  shrink: {
    flexShrink: 1,
  },
  button: {
    position: 'absolute',
    top: 8,
    right: 4,
  },
  icon: {
    width: 48,
    height: 48,
    margin: 0,
  },
  divider: {
    marginTop: 8,
    marginBottom: 10,
  },
});
