import React, { useEffect, useState } from 'react';
import { Keyboard, Platform } from 'react-native';
import { usePathname } from 'expo-router';
import { NativeTabs } from 'expo-router/native-tabs';
import { usePalette } from '../../theme/palette';
import { TabBarHidden } from '../../hooks/useTabBarHidden';

export default function TabLayout() {
  const palette = usePalette();
  const pathname = usePathname();
  const [hidden, setHidden] = useState(false);

  // Leaving a tab ends text editing, which saves the API key fields
  useEffect(() => {
    Keyboard.dismiss();
  }, [pathname]);

  // On Android the bar follows the theme chosen in Settings, not the system's
  const colorScheme = Platform.OS === 'android' ? (palette.dark ? 'dark' : 'light') : undefined;

  return (
    <TabBarHidden.Provider value={setHidden}>
      <NativeTabs hidden={hidden} {...palette.tabBar} unstable_nativeProps={{ colorScheme }}>
        <NativeTabs.Trigger name="(collection)">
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
    </TabBarHidden.Provider>
  );
}
