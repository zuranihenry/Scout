import React from 'react';
import { View, StyleSheet } from 'react-native';
import type { ViewStyle } from 'react-native';
import { Switch, Text, TouchableRipple, useTheme } from 'react-native-paper';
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
        <View pointerEvents="none" importantForAccessibility="no-hide-descendants">
          <Switch value={checked} />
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
