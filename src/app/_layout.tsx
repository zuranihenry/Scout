import React from 'react';
import { useColorScheme, StyleSheet } from 'react-native';
import { PaperProvider } from 'react-native-paper';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Slot, ThemeProvider, DarkTheme, DefaultTheme } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { CollectionProvider } from '../context/CollectionContext';
import { SettingsProvider, useSettings } from '../context/SettingsContext';
import { RedErrorProvider } from '../context/RedErrorContext';
import { lightTheme, darkTheme, frogLightTheme, frogDarkTheme } from '../theme';

function AppContent() {
  const colorScheme = useColorScheme();
  const { settings } = useSettings();

  const isDark =
    settings.themeMode === 'dark' ||
    (settings.themeMode === 'system' && colorScheme === 'dark');
  const theme = settings.frogModeActive
    ? (isDark ? frogDarkTheme : frogLightTheme)
    : (isDark ? darkTheme : lightTheme);

  // The router paints this background behind every tab
  const navigationTheme = isDark ? DarkTheme : DefaultTheme;
  const navigationColors = {
    ...navigationTheme.colors,
    background: theme.colors.background,
  };

  return (
    <PaperProvider theme={theme}>
      <ThemeProvider value={{ ...navigationTheme, colors: navigationColors }}>
        <RedErrorProvider>
          <CollectionProvider>
            <Slot />
            <StatusBar style={isDark ? 'light' : 'dark'} />
          </CollectionProvider>
        </RedErrorProvider>
      </ThemeProvider>
    </PaperProvider>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <SettingsProvider>
        <AppContent />
      </SettingsProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
