import React, { useEffect } from 'react';
import { Keyboard, Platform } from 'react-native';
import { useTheme } from 'react-native-paper';
import { usePathname } from 'expo-router';
import { NativeTabs } from 'expo-router/native-tabs';

export default function TabLayout() {
  const theme = useTheme();
  const pathname = usePathname();

  // Leaving a tab ends text editing, which saves the API key fields
  useEffect(() => {
    Keyboard.dismiss();
  }, [pathname]);

  // iOS keeps the system bar and only gets the tint
  const barColors = Platform.OS === 'android' ? {
    backgroundColor: theme.colors.elevation.level2,
    indicatorColor: theme.colors.secondaryContainer,
    rippleColor: theme.colors.surfaceDisabled, // onSurface at 12%
    iconColor: { default: theme.colors.onSurfaceVariant, selected: theme.colors.onSecondaryContainer },
    labelStyle: {
      default: { color: theme.colors.onSurfaceVariant },
      selected: { color: theme.colors.onSurface },
    },
  } : undefined;

  // The bar follows the theme chosen in Settings, not the system's
  const colorScheme = theme.dark ? 'dark' : 'light';

  return (
    <NativeTabs tintColor={theme.colors.primary} unstable_nativeProps={{ colorScheme }} {...barColors}>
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
