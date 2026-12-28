import React from 'react';
import { Platform, StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Stack } from 'expo-router';
import { CollectionProvider } from '../context/CollectionContext';
import { SettingsProvider } from '../context/SettingsContext';
import { RedErrorProvider } from '../context/RedErrorContext';
import { PressingProvider } from '../context/PressingContext';
import ThemeRoot from '../theme/ThemeRoot';

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <SettingsProvider>
        <ThemeRoot>
          <RedErrorProvider>
            <CollectionProvider>
              <PressingProvider>
                <Stack screenOptions={{ headerShown: false }}>
                  <Stack.Screen name="(tabs)" />
                  <Stack.Screen name="pressing" options={{ presentation: 'modal', headerShown: Platform.OS === 'ios' }} />
                </Stack>
              </PressingProvider>
            </CollectionProvider>
          </RedErrorProvider>
        </ThemeRoot>
      </SettingsProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
