import React from 'react';
import { View, StyleSheet } from 'react-native';
import type { ViewStyle } from 'react-native';

/** Entries that belong together: a small gap between them, and round corners only at both ends. */
export function ListGroup({ children }: { children: React.ReactNode }) {
  return <View style={styles.group}>{children}</View>;
}

export function groupCorners(position: 'first' | 'middle' | 'last' | 'only'): ViewStyle {
  const top = position === 'first' || position === 'only' ? 16 : 4;
  const bottom = position === 'last' || position === 'only' ? 16 : 4;
  return {
    borderTopLeftRadius: top,
    borderTopRightRadius: top,
    borderBottomLeftRadius: bottom,
    borderBottomRightRadius: bottom,
  };
}

const styles = StyleSheet.create({
  group: {
    gap: 2,
  },
});
