import React from 'react';
import { useIsFocused } from 'expo-router';
import TabScreen from '../../components/TabScreen';
import ScanScreen from '../../screens/ScanScreen';

export default function ScanTab() {
  const isFocused = useIsFocused();

  return (
    <TabScreen>
      <ScanScreen isActive={isFocused} />
    </TabScreen>
  );
}
