import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { usePalette } from '../theme/palette';
import { rowText, useEm, useLargeType } from '../theme/type';
import type { RowStatus } from '../services/status';
import Tag from './Tag';
import { Star } from './icons';

interface Props {
  status: RowStatus;
  card?: boolean;
  wrap?: boolean;
}

export default function StatusLine({ status, card, wrap }: Props) {
  const palette = usePalette();
  const em = useEm();
  const largeType = useLargeType();
  const wrapping = wrap || largeType;
  const { tag, grey, bounty } = status;
  if (!tag && !grey && !bounty) return null;

  const columnGap = 0.62 * em;
  const text = [rowText, { color: palette.quiet }];

  return (
    <View style={[styles.line, { columnGap }]}>
      {(tag || !!grey) && (
        // Tag and grey text can't share the outer row: it would wrap the text before shortening it
        <View style={[styles.state, wrapping && styles.wrapping, { columnGap }]}>
          {tag && <Tag {...tag} card={card} style={wrapping && styles.shrink} />}
          {!!grey && (
            <Text style={[text, styles.shrink]} numberOfLines={wrapping ? undefined : 1} dynamicTypeRamp="footnote">
              {grey}
            </Text>
          )}
        </View>
      )}
      {!!bounty && (
        <View style={[styles.request, { columnGap: 0.23 * em }]}>
          <Star size={0.92 * em} color={palette.accent} />
          <Text style={text} dynamicTypeRamp="footnote">
            {bounty}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  line: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    rowGap: 2,
    minHeight: 20,
  },
  state: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
    maxWidth: '100%',
  },
  wrapping: {
    flexWrap: 'wrap',
    rowGap: 2,
  },
  shrink: {
    flexShrink: 1,
    minWidth: 0,
  },
  request: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 0,
  },
});
