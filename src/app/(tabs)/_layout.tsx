import React, { useEffect } from 'react';
import { Keyboard, Platform } from 'react-native';
import { usePathname } from 'expo-router';
import { NativeTabs } from 'expo-router/native-tabs';
import { usePalette } from '../../theme/palette';

export default function TabLayout() {
  const palette = usePalette();
  const pathname = usePathname();

  // Leaving a tab ends text editing, which saves the API key fields
  useEffect(() => {
    Keyboard.dismiss();
  }, [pathname]);

  // On Android the bar follows the theme chosen in Settings, not the system's
  const colorScheme = Platform.OS === 'android' ? (palette.dark ? 'dark' : 'light') : undefined;

  return (
    <NativeTabs {...palette.tabBar} unstable_nativeProps={{ colorScheme }}>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Icon sf={{ default: 'square.stack', selected: 'square.stack.fill' }} md="stacks" />
        <NativeTabs.Trigger.Label>Collection</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="scan">
        <NativeTabs.Trigger.Icon sf="barcode.viewfinder" md="barcode_scanner" />
        <NativeTabs.Trigger.Label>Scan</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="settings">
        <NativeTabs.Trigger.Icon sf={{ default: 'gearshape', selected: 'gearshape.fill' }} md="settings" />
        <NativeTabs.Trigger.Label>Settings</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
