import React from 'react';
import { View, StyleSheet } from 'react-native';
import type { ViewStyle } from 'react-native';
import { Text, TouchableRipple, useTheme } from 'react-native-paper';
import type { AppTheme } from '../theme';

type Position = 'first' | 'middle' | 'last' | 'only';

/** Entries that belong together: a small gap between them, and round corners only at both ends. */
export function ListGroup({ children }: { children: React.ReactNode }) {
  return <View style={styles.group}>{children}</View>;
}

export function groupCorners(position: Position): ViewStyle {
  const top = position === 'first' || position === 'only' ? 16 : 4;
  const bottom = position === 'last' || position === 'only' ? 16 : 4;
  return {
    borderTopLeftRadius: top,
    borderTopRightRadius: top,
    borderBottomLeftRadius: bottom,
    borderBottomRightRadius: bottom,
  };
}

interface EntryProps {
  position: Position;
  title: string;
  text?: string;
  checked?: boolean;  // Shows a switch, which the whole entry flips
  link?: boolean;
  onPress?: () => void;
}

export function ListEntry({ position, title, text, checked, link, onPress }: EntryProps) {
  const { colors } = useTheme<AppTheme>();
  const toggle = checked !== undefined;
  const content = (
    <View style={[styles.entry, !!text && styles.twoLines]}>
      <View style={styles.text}>
        <Text variant="bodyLarge">{title}</Text>
        {!!text && <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>{text}</Text>}
      </View>
      {toggle && (
        <View
          style={[
            styles.track,
            checked
              ? { backgroundColor: colors.primary, borderColor: colors.primary, alignItems: 'flex-end' }
              : { backgroundColor: colors.surfaceContainerHighest, borderColor: colors.outline },
          ]}
        >
          <View
            style={[
              styles.thumb,
              checked ? { backgroundColor: colors.onPrimary } : [styles.thumbOff, { backgroundColor: colors.outline }],
            ]}
          />
        </View>
      )}
    </View>
  );

  return (
    <View style={[styles.surface, groupCorners(position), { backgroundColor: colors.surfaceContainer }]}>
      {onPress ? (
        <TouchableRipple
          onPress={onPress}
          accessibilityRole={toggle ? 'switch' : link ? 'link' : 'button'}
          accessibilityState={toggle ? { checked } : undefined}
        >
          {content}
        </TouchableRipple>
      ) : content}
    </View>
  );
}

const styles = StyleSheet.create({
  group: {
    gap: 2,
  },
  track: {
    width: 52,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    paddingHorizontal: 2,
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  thumb: {
    width: 24,
    height: 24,
    borderRadius: 12,
  },
  thumbOff: {
    width: 16,
    height: 16,
    borderRadius: 8,
    marginLeft: 4,
  },
  surface: {
    overflow: 'hidden',
  },
  entry: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 16,
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  twoLines: {
    minHeight: 72,
  },
  text: {
    flex: 1,
  },
});
