import React from 'react';
import { Pressable, Text, StyleSheet } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import { Color } from 'expo-router';
import { usePalette } from '../theme/palette';

interface Props {
  title: string;
  onPress: () => void;
  kind: 'filled' | 'grey';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

export default function PillButton({ title, onPress, kind, disabled, style }: Props) {
  const palette = usePalette();
  const filled = kind === 'filled';
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: filled ? palette.solid : Color.ios.secondarySystemFill },
        pressed && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}
    >
      <Text
        style={[styles.title, { color: filled ? palette.onSolid : palette.text }]}
        dynamicTypeRamp="headline"
        numberOfLines={1}
      >
        {title}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 44,
    borderRadius: 22,
    borderCurve: 'continuous',
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.6,
  },
  disabled: {
    opacity: 0.4,
  },
  title: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '600',
  },
});
