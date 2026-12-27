import React from 'react';
import { PaperProvider } from 'react-native-paper';
import { ThemeProvider, DarkTheme, DefaultTheme } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useAppTheme } from './index';

export default function ThemeRoot({ children }: { children: React.ReactNode }) {
  const theme = useAppTheme();

  // The router paints this background behind every tab
  const navigationTheme = theme.dark ? DarkTheme : DefaultTheme;
  const navigationColors = {
    ...navigationTheme.colors,
    background: theme.colors.surface,
  };

  return (
    <PaperProvider theme={theme}>
      <ThemeProvider value={{ ...navigationTheme, colors: navigationColors }}>
        {children}
        <StatusBar style={theme.dark ? 'light' : 'dark'} />
      </ThemeProvider>
    </PaperProvider>
  );
}
