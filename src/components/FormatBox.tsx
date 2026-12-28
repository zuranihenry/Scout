import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { usePalette } from '../theme/palette';
import { formatText, formatRadius } from '../theme/type';

export default function FormatBox({ label, edge }: { label: string; edge?: string }) {
  const palette = usePalette();
  return (
    <View style={[styles.box, { borderColor: edge ?? palette.edge }]}>
      <Text style={[formatText, styles.label, { color: palette.quiet }]} dynamicTypeRamp="caption2">
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexShrink: 0,
    borderWidth: 1,
    borderRadius: formatRadius,
    paddingHorizontal: 3,
  },
  // The border lies inside the line height
  label: {
    marginVertical: -1,
  },
});
