import React from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Slot } from 'expo-router';
import { CollectionProvider } from '../context/CollectionContext';
import { SettingsProvider } from '../context/SettingsContext';
import { RedErrorProvider } from '../context/RedErrorContext';
import ThemeRoot from '../theme/ThemeRoot';

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <SettingsProvider>
        <ThemeRoot>
          <RedErrorProvider>
            <CollectionProvider>
              <Slot />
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
