import { useMemo } from 'react';
import { DynamicColorIOS, useColorScheme } from 'react-native';
import { Color } from 'expo-router';
import { useSettings } from '../context/SettingsContext';
import type { Palette } from '../types';

const grounds = {
  light: {
    ground: '#ffffff',
    edge: 'rgba(60,60,67,0.62)',
    line: 'rgba(60,60,67,0.62)',
    lineFaint: 'rgba(60,60,67,0.32)',
    crate: 'rgba(118,118,128,0.12)',
    sleeveLine: 'rgba(60,60,67,0.62)',
    placeholder: 'rgba(118,118,128,0.12)',
  },
  dark: {
    ground: '#000000',
    edge: 'rgba(235,235,245,0.62)',
    line: 'rgba(235,235,245,0.62)',
    lineFaint: 'rgba(235,235,245,0.32)',
    crate: 'rgba(118,118,128,0.24)',
    sleeveLine: 'rgba(235,235,245,0.62)',
    placeholder: 'rgba(118,118,128,0.24)',
  },
};

// Tints are mixed opaquely over the ground, so the tip and the field of a tag meet without a seam
const scout = {
  light: {
    accent: '#c8145a',
    solid: '#c8145a',
    onTagTint: '#c8145a',
    tagTint: '#f8e0ea',
    tagTintCard: '#f8e0ea',
    sleeve: '#f7dee8',
  },
  dark: {
    accent: '#ff80ab',
    solid: '#dc1c66',
    onTagTint: '#ff80ab',
    tagTint: '#211116',
    tagTintCard: '#3a2930',
    sleeve: '#241218',
  },
};

const frog = {
  light: {
    accent: '#2e7d32',
    solid: '#2e7d32',
    onTagTint: '#1b5e20',
    tagTint: '#e4eee4',
    tagTintCard: '#e4eee4',
    sleeve: '#e2ede2',
  },
  dark: {
    accent: '#66bb6a',
    solid: '#2e7d32',
    onTagTint: '#66bb6a',
    tagTint: '#0d180e',
    tagTintCard: '#263128',
    sleeve: '#0e1a0f',
  },
};

const tint = DynamicColorIOS({
  light: '#c8145a',
  dark: '#ff80ab',
  highContrastLight: '#a80f4b',
  highContrastDark: '#ffa3c2',
});

const quiet = DynamicColorIOS({
  light: 'rgba(60,60,67,0.74)',
  dark: 'rgba(235,235,245,0.62)',
  highContrastLight: 'rgba(60,60,67,0.86)',
  highContrastDark: 'rgba(235,235,245,0.78)',
});

export function usePalette(): Palette {
  const dark = useColorScheme() === 'dark';
  const frogMode = useSettings().settings.frogModeActive;

  return useMemo(() => {
    const mode = dark ? 'dark' : 'light';
    const accents = (frogMode ? frog : scout)[mode];
    return {
      dark,
      ...grounds[mode],
      ...accents,
      onSolid: '#ffffff',
      text: Color.ios.label,
      muted: Color.ios.secondaryLabel,
      quiet,
      faint: Color.ios.tertiaryLabel,
      accentText: frogMode ? accents.accent : tint,
      tabBar: { tintColor: accents.accent },
    };
  }, [dark, frogMode]);
}
