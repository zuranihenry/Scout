import React from 'react';
import { View, Platform, StyleSheet } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';

export default function TabScreen({ children }: { children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  // On Android the tab bar already keeps the content above itself
  const paddingBottom = Platform.OS === 'ios' ? insets.bottom : 0;

  return (
    <View style={[styles.root, { paddingTop: insets.top, paddingBottom }]}>
      {/* Snackbars add the insets themselves, so they start from zero in here */}
      <SafeAreaProvider>{children}</SafeAreaProvider>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
