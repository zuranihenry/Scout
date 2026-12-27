import { useEffect, useMemo, useState } from 'react';
import { Appearance, AppState, Platform, useColorScheme } from 'react-native';
import { MD3DarkTheme, MD3LightTheme } from 'react-native-paper';
import type { MD3Theme } from 'react-native-paper';
import { Color } from 'expo-router';
import { useSettings } from '../context/SettingsContext';

// Paper has no roles for the surface containers
export type AppTheme = MD3Theme & {
  colors: {
    surfaceContainerLowest: string;
    surfaceContainerLow: string;
    surfaceContainer: string;
    surfaceContainerHigh: string;
    surfaceContainerHighest: string;
  };
};

export const lightTheme: AppTheme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    primary: '#bd0054',
    onPrimary: '#ffffff',
    primaryContainer: '#ffd9df',
    onPrimaryContainer: '#91003e',
    secondary: '#75565c',
    onSecondary: '#ffffff',
    secondaryContainer: '#ffd9df',
    onSecondaryContainer: '#5b3f45',
    tertiary: '#7a5732',
    onTertiary: '#ffffff',
    tertiaryContainer: '#ffdcbd',
    onTertiaryContainer: '#60401d',
    error: '#ba1a1a',
    onError: '#ffffff',
    errorContainer: '#ffdad5',
    onErrorContainer: '#950007',
    background: '#fff8f7',
    onBackground: '#22191b',
    surface: '#fff8f7',
    onSurface: '#22191b',
    surfaceVariant: '#efdee0',
    onSurfaceVariant: '#524346',
    outline: '#847375',
    outlineVariant: '#d6c2c4',
    inverseSurface: '#382e2f',
    inverseOnSurface: '#feedee',
    inversePrimary: '#ffb1c1',
    scrim: 'rgba(0, 0, 0, 0.32)',
    elevation: {
      ...MD3LightTheme.colors.elevation,
      level1: '#fff0f1',
      level2: '#fbeaec',
      level3: '#f5e4e6',
      level4: '#f5e4e6',
      level5: '#efdee0',
    },
    surfaceContainerLowest: '#ffffff',
    surfaceContainerLow: '#fff0f1',
    surfaceContainer: '#fbeaec',
    surfaceContainerHigh: '#f5e4e6',
    surfaceContainerHighest: '#efdee0',
  },
};

export const darkTheme: AppTheme = {
  ...MD3DarkTheme,
  colors: {
    ...MD3DarkTheme.colors,
    primary: '#ffb1c1',
    onPrimary: '#68002a',
    primaryContainer: '#91003e',
    onPrimaryContainer: '#ffd9df',
    secondary: '#e4bdc3',
    onSecondary: '#43292f',
    secondaryContainer: '#5b3f45',
    onSecondaryContainer: '#ffd9df',
    tertiary: '#ecbe91',
    onTertiary: '#462a09',
    tertiaryContainer: '#60401d',
    onTertiaryContainer: '#ffdcbd',
    error: '#ffb4ab',
    onError: '#6b0002',
    errorContainer: '#950007',
    onErrorContainer: '#ffdad5',
    background: '#191113',
    onBackground: '#efdee0',
    surface: '#191113',
    onSurface: '#efdee0',
    surfaceVariant: '#3c3234',
    onSurfaceVariant: '#d6c2c4',
    outline: '#9e8c8f',
    outlineVariant: '#524346',
    inverseSurface: '#efdee0',
    inverseOnSurface: '#382e2f',
    inversePrimary: '#bd0054',
    scrim: 'rgba(0, 0, 0, 0.5)',
    elevation: {
      ...MD3DarkTheme.colors.elevation,
      level1: '#22191b',
      level2: '#261d1f',
      level3: '#312829',
      level4: '#312829',
      level5: '#3c3234',
    },
    surfaceContainerLowest: '#140c0e',
    surfaceContainerLow: '#22191b',
    surfaceContainer: '#261d1f',
    surfaceContainerHigh: '#312829',
    surfaceContainerHighest: '#3c3234',
  },
};

export const frogLightTheme: AppTheme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    primary: '#2e7d32',
    secondary: '#1b5e20',
    primaryContainer: '#a5d6a7',
    onPrimaryContainer: '#1b5e20',
    secondaryContainer: '#e8f5e9',
    background: '#e8f5e9',
    surface: '#f1f8e9',
    surfaceVariant: '#c8e6c9',
    elevation: {
      ...MD3LightTheme.colors.elevation,
      level0: '#e8f5e9',
      level1: '#dcedc8',
      level2: '#c5e1a5',
      level3: '#aed581',
      level4: '#9ccc65',
      level5: '#8bc34a',
    },
    surfaceContainerLowest: '#f1f8e9',
    surfaceContainerLow: '#dcedc8',
    surfaceContainer: '#c5e1a5',
    surfaceContainerHigh: '#aed581',
    surfaceContainerHighest: '#8bc34a',
  },
};

export const frogDarkTheme: AppTheme = {
  ...MD3DarkTheme,
  colors: {
    ...MD3DarkTheme.colors,
    primary: '#66bb6a',
    secondary: '#a5d6a7',
    primaryContainer: '#1b5e20',
    onPrimaryContainer: '#a5d6a7',
    secondaryContainer: '#1b3d1e',
    background: '#0a1f0c',
    surface: '#112214',
    surfaceVariant: '#1e3620',
    elevation: {
      ...MD3DarkTheme.colors.elevation,
      level0: '#0a1f0c',
      level1: '#112214',
      level2: '#1a3a1c',
      level3: '#1e4620',
      level4: '#225224',
      level5: '#265e28',
    },
    surfaceContainerLowest: '#112214',
    surfaceContainerLow: '#112214',
    surfaceContainer: '#1a3a1c',
    surfaceContainerHigh: '#1e4620',
    surfaceContainerHighest: '#265e28',
  },
};

// Material You starts with Android 12
export const hasSystemColors = Platform.OS === 'android' && Number(Platform.Version) >= 31;

export function systemTheme(dark: boolean): AppTheme | null {
  const d = Color.android.dynamic as Record<string, string>;
  if (!d.primary) return null;
  const base = dark ? MD3DarkTheme : MD3LightTheme;
  return {
    ...base,
    colors: {
      ...base.colors,
      primary: d.primary,
      onPrimary: d.onPrimary,
      primaryContainer: d.primaryContainer,
      onPrimaryContainer: d.onPrimaryContainer,
      secondary: d.secondary,
      onSecondary: d.onSecondary,
      secondaryContainer: d.secondaryContainer,
      onSecondaryContainer: d.onSecondaryContainer,
      tertiary: d.tertiary,
      onTertiary: d.onTertiary,
      tertiaryContainer: d.tertiaryContainer,
      onTertiaryContainer: d.onTertiaryContainer,
      error: d.error,
      onError: d.onError,
      errorContainer: d.errorContainer,
      onErrorContainer: d.onErrorContainer,
      background: d.background,
      onBackground: d.onBackground,
      surface: d.surface,
      onSurface: d.onSurface,
      surfaceVariant: d.surfaceVariant,
      onSurfaceVariant: d.onSurfaceVariant,
      outline: d.outline,
      outlineVariant: d.outlineVariant,
      inverseSurface: d.surfaceInverse,
      inverseOnSurface: d.onSurfaceInverse,
      inversePrimary: d.primaryInverse,
      elevation: {
        ...base.colors.elevation,
        level1: d.surfaceContainerLow,
        level2: d.surfaceContainer,
        level3: d.surfaceContainerHigh,
        level4: d.surfaceContainerHigh,
        level5: d.surfaceContainerHighest,
      },
      surfaceContainerLowest: d.surfaceContainerLowest,
      surfaceContainerLow: d.surfaceContainerLow,
      surfaceContainer: d.surfaceContainer,
      surfaceContainerHigh: d.surfaceContainerHigh,
      surfaceContainerHighest: d.surfaceContainerHighest,
    },
  };
}

export function useAppTheme(): AppTheme {
  const { themeMode, systemColors, frogModeActive } = useSettings().settings;
  const scheme = useColorScheme();
  const [resumed, setResumed] = useState(0);
  const dark = themeMode === 'dark' || (themeMode === 'system' && scheme === 'dark');

  // The system colors follow Appearance, not the theme chosen in Settings
  useEffect(() => {
    Appearance.setColorScheme(themeMode === 'system' ? 'unspecified' : themeMode);
  }, [themeMode]);

  // The wallpaper can change while the app is in the background
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') setResumed((count) => count + 1);
    });
    return () => sub.remove();
  }, []);

  return useMemo(() => {
    if (frogModeActive) return dark ? frogDarkTheme : frogLightTheme;
    const system = systemColors && hasSystemColors ? systemTheme(dark) : null;
    return system ?? (dark ? darkTheme : lightTheme);
  }, [frogModeActive, systemColors, dark, scheme, resumed]);
}
