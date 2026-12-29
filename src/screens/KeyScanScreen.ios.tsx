import React, { useEffect } from 'react';
import { AccessibilityInfo, ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { CameraView } from 'expo-camera';
import { Color, Stack, router } from 'expo-router';
import { useCameraPermission } from '../hooks/useCameraPermission';
import { useKeyScan } from '../hooks/useKeyScan';
import { usePalette } from '../theme/palette';
import { Group, Row } from '../components/Group';
import PillButton from '../components/PillButton';

export default function KeyScanScreen() {
  const palette = usePalette();
  const permission = useCameraPermission();
  const { camera, ready, onReady, reading, keys, error, scan, choose } = useKeyScan();

  const message = error ?? (keys.length > 0 ? 'Choose the key.' : 'Fit the whole key in the picture.');
  useEffect(() => {
    if (error || keys.length > 0) AccessibilityInfo.announceForAccessibility(message);
  }, [error, keys, message]);

  const muted = [styles.subheadline, styles.centered, { color: palette.muted }];

  let content: React.ReactNode;
  if (permission.status === 'loading') {
    content = <ActivityIndicator style={styles.fill} />;
  } else if (permission.status === 'denied') {
    content = (
      <View style={styles.denied}>
        <Text style={[styles.title, { color: palette.text }]} dynamicTypeRamp="title2" accessibilityRole="header">
          Camera Access Needed
        </Text>
        <Text style={muted} dynamicTypeRamp="subheadline">Scout uses the camera to read the key.</Text>
        <PillButton
          title={permission.canAsk ? 'Allow Camera' : 'Open Settings'}
          kind="filled"
          onPress={permission.request}
          style={styles.deniedButton}
        />
      </View>
    );
  } else {
    content = (
      <>
        <View style={styles.camera}>
          <CameraView ref={camera} style={StyleSheet.absoluteFill} facing="back" onCameraReady={onReady} />
        </View>
        <PillButton
          title={reading ? 'Reading' : 'Scan'}
          kind="filled"
          onPress={scan}
          disabled={!ready || reading}
          style={styles.button}
        />
        <Text style={[muted, styles.message]} dynamicTypeRamp="subheadline">{message}</Text>
        {keys.length > 0 && (
          <Group>
            {keys.map((key) => <Row key={key} title={key} onPress={() => choose(key)} />)}
          </Group>
        )}
      </>
    );
  }

  return (
    <>
      <Stack.Screen options={{ title: 'Scan Key' }} />
      <Stack.Toolbar placement="left">
        <Stack.Toolbar.Button icon="xmark" accessibilityLabel="Close" onPress={() => router.back()} />
      </Stack.Toolbar>
      <ScrollView
        style={styles.screen}
        contentContainerStyle={styles.content}
        contentInsetAdjustmentBehavior="automatic"
      >
        {content}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: Color.ios.systemGroupedBackground,
  },
  content: {
    flexGrow: 1,
    paddingBottom: 16,
  },
  fill: {
    flex: 1,
  },
  centered: {
    textAlign: 'center',
  },
  title: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '700',
    textAlign: 'center',
  },
  subheadline: {
    fontSize: 15,
    lineHeight: 20,
  },
  denied: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    rowGap: 4,
  },
  deniedButton: {
    marginTop: 14,
  },
  camera: {
    height: 400,
    marginHorizontal: 16,
    borderRadius: 26,
    borderCurve: 'continuous',
    overflow: 'hidden',
    backgroundColor: '#000000',
  },
  button: {
    marginTop: 16,
    marginHorizontal: 16,
  },
  message: {
    marginVertical: 14,
    marginHorizontal: 16,
  },
});
