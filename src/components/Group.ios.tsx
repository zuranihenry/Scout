import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Color } from 'expo-router';
import { isLiquidGlassAvailable } from 'expo-glass-effect';
import { SymbolView } from 'expo-symbols';
import { usePalette } from '../theme/palette';

// Groups got rounder and rows taller with iOS 26
const glass = isLiquidGlassAvailable();

interface GroupProps {
  header?: string;
  footer?: string;
  inset?: number;  // Where the lines between the rows start
  children: React.ReactNode;
}

export function Group({ header, footer, inset = 16, children }: GroupProps) {
  const palette = usePalette();
  return (
    <View style={styles.section}>
      {!!header && (
        <Text style={[styles.header, { color: palette.muted }]} dynamicTypeRamp="subheadline" accessibilityRole="header">
          {header}
        </Text>
      )}
      <View style={styles.group}>
        {React.Children.toArray(children).map((child, index) => (
          <React.Fragment key={index}>
            {index > 0 && <View style={[styles.line, { marginLeft: inset }]} />}
            {child}
          </React.Fragment>
        ))}
      </View>
      {!!footer && (
        <Text style={[styles.footer, { color: palette.muted }]} dynamicTypeRamp="footnote">
          {footer}
        </Text>
      )}
    </View>
  );
}

interface RowProps {
  title: string;
  value?: string;
  onPress?: () => void;
  children?: React.ReactNode;
  tint?: boolean;
}

export function Row({ title, value, onPress, children, tint }: RowProps) {
  const palette = usePalette();
  const content = (
    <>
      <Text style={[styles.title, { color: tint ? palette.accentText : palette.text }]} dynamicTypeRamp="body">
        {title}
      </Text>
      {value !== undefined && (
        <Text style={[styles.value, { color: palette.muted }]} dynamicTypeRamp="body">
          {value}
        </Text>
      )}
      {children}
      {onPress && !tint && (
        <SymbolView name="chevron.right" size={14} weight="semibold" tintColor={Color.ios.tertiaryLabel} />
      )}
    </>
  );

  if (!onPress) return <View style={styles.row}>{content}</View>;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  section: {
    marginHorizontal: 16,
  },
  header: {
    marginHorizontal: 16,
    marginBottom: 7,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600',
  },
  group: {
    borderRadius: glass ? 26 : 10,
    borderCurve: 'continuous',
    overflow: 'hidden',
    backgroundColor: Color.ios.secondarySystemGroupedBackground,
  },
  line: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: Color.ios.separator,
  },
  footer: {
    marginHorizontal: 16,
    marginTop: 7,
    fontSize: 13,
    lineHeight: 18,
  },
  row: {
    minHeight: glass ? 52 : 44,
    paddingVertical: 6,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    columnGap: 10,
  },
  pressed: {
    backgroundColor: Color.ios.systemGray5,
  },
  title: {
    flexShrink: 1,
    fontSize: 17,
    lineHeight: 22,
  },
  value: {
    flex: 1,
    textAlign: 'right',
    fontSize: 17,
    lineHeight: 22,
  },
});
