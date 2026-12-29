import React from 'react';
import { Platform } from 'react-native';
import { Stack } from 'expo-router';
import { usePalette } from '../../../theme/palette';

export default function CollectionLayout() {
  const palette = usePalette();
  return <Stack screenOptions={{ headerShown: Platform.OS === 'ios', headerTintColor: palette.accent }} />;
}
