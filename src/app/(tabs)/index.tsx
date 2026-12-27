import React from 'react';
import { useIsFocused } from 'expo-router';
import TabScreen from '../../components/TabScreen';
import CollectionScreen from '../../screens/CollectionScreen';

export default function CollectionTab() {
  const isFocused = useIsFocused();

  return (
    <TabScreen>
      <CollectionScreen isActive={isFocused} />
    </TabScreen>
  );
}
