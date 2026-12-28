import React, { useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { usePalette } from '../theme/palette';
import { tagText, trackerWeight, useEm } from '../theme/type';

interface Props {
  label: string;
  word: string;
  filled: boolean;
  card?: boolean;
  style?: StyleProp<ViewStyle>;
}

export default function Tag({ label, word, filled, card, style }: Props) {
  const palette = usePalette();
  const em = useEm();
  // The tip follows the field, which is two lines high when the text wraps
  const [h, setH] = useState(1.54 * em);

  const fill = filled ? palette.solid : card ? palette.tagTintCard : palette.tagTint;
  const w = 0.85 * em;
  const b = 0.46 * em;
  const r = 0.15 * em;
  const tip = `M${w} 0V${h}H${b}L0 ${h - b}V${b}L${b} 0Z`;
  const hole = `M${0.56 * em - r} ${h / 2}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;

  return (
    <View style={[styles.tag, style]}>
      <Svg width={w} height={h} style={[styles.tip, { minWidth: w, minHeight: h }]} accessible={false}>
        <Path d={tip + hole} fill={fill} fillRule="evenodd" />
      </Svg>
      <View
        style={[styles.field, { backgroundColor: fill, paddingLeft: 0.2 * em, paddingRight: 0.54 * em }]}
        onLayout={(e) => setH(e.nativeEvent.layout.height)}
      >
        <Text
          style={[tagText, { color: filled ? palette.onSolid : palette.onTagTint }]}
          dynamicTypeRamp="footnote"
          accessible={false}
        >
          <Text style={styles.tracker}>{label}</Text> {word}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tag: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  // Overlaps the field, or a seam shows at fractional sizes
  tip: {
    marginRight: -StyleSheet.hairlineWidth,
  },
  field: {
    flexShrink: 1,
    justifyContent: 'center',
    borderTopRightRadius: 4,
    borderBottomRightRadius: 4,
  },
  tracker: {
    fontWeight: trackerWeight,
  },
});
