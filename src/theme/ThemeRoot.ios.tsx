import React from 'react';
import { useColorScheme } from 'react-native';
import { ThemeProvider, DarkTheme, DefaultTheme } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { usePalette } from './palette';

export default function ThemeRoot({ children }: { children: React.ReactNode }) {
  const dark = useColorScheme() === 'dark';
  const palette = usePalette();

  const navigationTheme = dark ? DarkTheme : DefaultTheme;
  const navigationColors = {
    ...navigationTheme.colors,
    primary: palette.accent,
  };

  return (
    <ThemeProvider value={{ ...navigationTheme, colors: navigationColors }}>
      {children}
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}
