import React from 'react';
import { useColorScheme } from 'react-native';
import { PaperProvider } from 'react-native-paper';
import { ThemeProvider, DarkTheme, DefaultTheme } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSettings } from '../context/SettingsContext';
import { lightTheme, darkTheme, frogLightTheme, frogDarkTheme } from './index';
import { usePalette } from './palette';

export default function ThemeRoot({ children }: { children: React.ReactNode }) {
  const dark = useColorScheme() === 'dark';
  const { settings } = useSettings();
  const palette = usePalette();

  const paperTheme = settings.frogModeActive
    ? (dark ? frogDarkTheme : frogLightTheme)
    : (dark ? darkTheme : lightTheme);

  const navigationTheme = dark ? DarkTheme : DefaultTheme;
  const navigationColors = {
    ...navigationTheme.colors,
    primary: palette.accent,
  };

  return (
    <PaperProvider theme={paperTheme}>
      <ThemeProvider value={{ ...navigationTheme, colors: navigationColors }}>
        {children}
        <StatusBar style="auto" />
      </ThemeProvider>
    </PaperProvider>
  );
}
