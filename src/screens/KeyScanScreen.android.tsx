import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { ActivityIndicator, Appbar, Button, Text, TouchableRipple, useTheme } from 'react-native-paper';
import { CameraView } from 'expo-camera';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { AppTheme } from '../theme';
import { useCameraPermission } from '../hooks/useCameraPermission';
import { useKeyScan } from '../hooks/useKeyScan';
import { monoText } from '../theme/type';
import { groupCorners } from '../components/ListGroup';

export default function KeyScanScreen() {
  const { colors } = useTheme<AppTheme>();
  const insets = useSafeAreaInsets();
  const permission = useCameraPermission();
  const { camera, ready, onReady, reading, keys, error, scan, choose } = useKeyScan();

  const muted = { color: colors.onSurfaceVariant };

  let content: React.ReactNode;
  if (permission.status === 'loading') {
    content = <ActivityIndicator style={styles.fill} />;
  } else if (permission.status === 'denied') {
    content = (
      <View style={styles.denied}>
        <Text variant="titleLarge" style={styles.centered}>Camera access needed</Text>
        <Text variant="bodyMedium" style={[styles.centered, muted]}>Scout uses the camera to read the key.</Text>
        <Button mode="contained" onPress={permission.request} style={styles.deniedButton}>
          {permission.canAsk ? 'Allow camera' : 'Open settings'}
        </Button>
      </View>
    );
  } else {
    content = (
      <>
        <View style={styles.camera}>
          <CameraView ref={camera} style={StyleSheet.absoluteFill} facing="back" onCameraReady={onReady} />
        </View>
        <Button
          mode="contained"
          icon="camera"
          onPress={scan}
          loading={reading}
          disabled={!ready || reading}
          style={styles.button}
        >
          Scan
        </Button>
        <Text variant="bodyMedium" style={[styles.centered, styles.message, muted]} accessibilityLiveRegion="polite">
          {error ?? (keys.length > 0 ? 'Choose the key.' : 'Fit the whole key in the picture.')}
        </Text>
        {keys.length > 0 && (
          <View style={styles.keys}>
            {keys.map((key, i) => {
              const first = i === 0;
              const last = i === keys.length - 1;
              return (
                <View
                  key={key}
                  style={[
                    styles.key,
                    groupCorners(first ? 'first' : last ? 'last' : 'middle'),
                    { backgroundColor: colors.surfaceContainer },
                  ]}
                >
                  <TouchableRipple onPress={() => choose(key)} accessibilityRole="button" style={styles.keyText}>
                    <Text variant="bodyLarge" style={monoText}>{key}</Text>
                  </TouchableRipple>
                </View>
              );
            })}
          </View>
        )}
      </>
    );
  }

  return (
    <View style={[styles.fill, { backgroundColor: colors.surface }]}>
      <Appbar.Header mode="small">
        <Appbar.Action icon="close" accessibilityLabel="Close" onPress={() => router.back()} />
        <Appbar.Content title="Scan key" />
      </Appbar.Header>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 16 }]}>{content}</ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    paddingHorizontal: 16,
  },
  fill: {
    flex: 1,
  },
  centered: {
    textAlign: 'center',
  },
  denied: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    rowGap: 8,
  },
  deniedButton: {
    marginTop: 16,
  },
  camera: {
    height: 360,
    borderRadius: 28,
    overflow: 'hidden',
    backgroundColor: '#000000',
  },
  button: {
    marginTop: 16,
  },
  message: {
    marginTop: 12,
  },
  keys: {
    marginTop: 16,
    gap: 2,
  },
  key: {
    overflow: 'hidden',
  },
  keyText: {
    minHeight: 56,
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
});
