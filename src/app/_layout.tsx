import React from 'react';
import { Platform, StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Stack } from 'expo-router';
import { CollectionProvider } from '../context/CollectionContext';
import { SettingsProvider } from '../context/SettingsContext';
import { RedErrorProvider } from '../context/RedErrorContext';
import { TrackerCheckProvider } from '../context/TrackerCheckContext';
import { PressingProvider } from '../context/PressingContext';
import { KeyScanProvider } from '../context/KeyScanContext';
import TrackerAlerts from '../components/TrackerAlerts';
import ThemeRoot from '../theme/ThemeRoot';

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <SettingsProvider>
        <ThemeRoot>
          <RedErrorProvider>
            <CollectionProvider>
              <TrackerCheckProvider>
                <PressingProvider>
                  <KeyScanProvider>
                    <Stack screenOptions={{ headerShown: false }}>
                      <Stack.Screen name="(tabs)" />
                      <Stack.Screen name="pressing" options={{ presentation: 'modal', headerShown: Platform.OS === 'ios' }} />
                      <Stack.Screen name="key-scan" options={{ presentation: 'modal', headerShown: Platform.OS === 'ios' }} />
                    </Stack>
                  </KeyScanProvider>
                  <TrackerAlerts />
                </PressingProvider>
              </TrackerCheckProvider>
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
