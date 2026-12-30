import React, { useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { ActivityIndicator, Appbar, Button, IconButton, Snackbar, Text, useTheme } from 'react-native-paper';
import { CameraView } from 'expo-camera';
import { router, useIsFocused } from 'expo-router';
import type { AppTheme } from '../theme';
import { useSettings } from '../context/SettingsContext';
import { useCameraPermission } from '../hooks/useCameraPermission';
import { useScan } from '../hooks/useScan';
import { carrierOf, formatLabel, isPictureDisc, vinylColor } from '../services/format';
import { monoText, useLargeType } from '../theme/type';
import BarcodeDialog from '../components/BarcodeDialog';
import FormatBox from '../components/FormatBox';
import ListNameDialog from '../components/ListNameDialog';
import ScanFrame from '../components/ScanFrame';
import Sleeve from '../components/Sleeve';
import SplitButton from '../components/SplitButton';
import StatusLine from '../components/StatusLine';

export default function ScanScreen() {
  const { colors } = useTheme<AppTheme>();
  const permission = useCameraPermission();
  const scan = useScan(useIsFocused());
  const { state, notice } = scan;
  const [namingList, setNamingList] = useState(false);
  // Keeps the text in place while the snackbar fades out
  const shownNotice = useRef(notice);
  if (notice) shownNotice.current = notice;
  const shown = shownNotice.current;
  const action = shown?.tracker
    ? { label: 'Settings', onPress: () => router.dismissTo('/settings') }
    : shown?.action;

  const muted = { color: colors.onSurfaceVariant };

  const createList = (name: string) => {
    setNamingList(false);
    const list = scan.addList(name);
    if (typeof list !== 'string') scan.setTargetList(list.id);
  };

  let content: React.ReactNode;
  if (permission.status === 'loading') {
    content = <ActivityIndicator style={styles.fill} />;
  } else if (permission.status === 'denied') {
    content = (
      <View style={styles.denied}>
        <Text variant="titleLarge" style={styles.centered}>Camera access needed</Text>
        <Text variant="bodyMedium" style={[styles.centered, muted]}>Scout uses the camera to read barcodes.</Text>
        <Button mode="contained" onPress={permission.request} style={styles.deniedButton}>
          {permission.canAsk ? 'Allow camera' : 'Open settings'}
        </Button>
      </View>
    );
  } else {
    content = (
      <>
        <View style={styles.camera}>
          {scan.active && (
            <>
              <CameraView
                style={StyleSheet.absoluteFill}
                facing="back"
                enableTorch={scan.torch}
                barcodeScannerSettings={{ barcodeTypes: ['ean13', 'upc_a', 'upc_e'] }}
                onBarcodeScanned={state === 'idle' && !scan.manual ? scan.onScanned : undefined}
              />
              <ScanFrame found={state !== 'idle'} digits={scan.barcode} />
            </>
          )}
          {scan.active && scan.stack !== null && (
            <View style={styles.stack} pointerEvents="none">
              <Text variant="labelLarge" style={styles.stackText}>
                {scan.stack > 0 ? `Stack · ${scan.stack} added to ${scan.lastList.name}` : 'Stack · adds every scan'}
              </Text>
            </View>
          )}
          {scan.active && state === 'idle' && (
            <View style={styles.cameraButtons} pointerEvents="box-none">
              <IconButton
                icon="keyboard-outline"
                size={24}
                iconColor="#ffffff"
                containerColor="rgba(0, 0, 0, 0.55)"
                onPress={() => scan.setManual(true)}
                accessibilityLabel="Look up without scanning"
                style={styles.cameraButton}
              />
              <IconButton
                icon={scan.stack !== null ? 'layers' : 'layers-outline'}
                size={24}
                iconColor={scan.stack !== null ? colors.onPrimaryContainer : '#ffffff'}
                containerColor={scan.stack !== null ? colors.primaryContainer : 'rgba(0, 0, 0, 0.55)'}
                onPress={scan.toggleStack}
                accessibilityLabel={scan.stack !== null ? 'Stop scanning a stack' : 'Scan a stack'}
                style={styles.cameraButton}
              />
              <IconButton
                icon={scan.torch ? 'flashlight' : 'flashlight-off'}
                size={24}
                iconColor={scan.torch ? colors.onPrimaryContainer : '#ffffff'}
                containerColor={scan.torch ? colors.primaryContainer : 'rgba(0, 0, 0, 0.55)'}
                onPress={() => scan.setTorch(!scan.torch)}
                accessibilityLabel={scan.torch ? 'Turn off flashlight' : 'Turn on flashlight'}
                style={styles.cameraButton}
              />
            </View>
          )}
        </View>
        {scan.settingsLoaded && !scan.hasToken && (
          <View style={[styles.card, styles.outlined, { borderColor: colors.outlineVariant }]}>
            <Text variant="titleMedium">No Discogs token</Text>
            <Text variant="bodyMedium" style={[styles.tokenText, muted]}>
              Barcodes are looked up on Discogs, which needs a personal access token.
            </Text>
            <Button
              mode="contained"
              onPress={() => router.dismissTo({ pathname: '/settings', params: { focus: 'discogs' } })}
              style={styles.tokenButton}
            >
              Add token
            </Button>
          </View>
        )}
        {state === 'looking_up' && (
          <View style={styles.progress} accessibilityLiveRegion="polite">
            <ActivityIndicator size={20} />
            <Text variant="bodyMedium" style={muted}>Looking up on Discogs</Text>
          </View>
        )}
        {state === 'result' && <ResultCard scan={scan} onNewList={() => setNamingList(true)} />}
        {state === 'idle' && scan.lastAdded && (
          <View style={styles.last}>
            <Text variant="labelLarge" style={muted} accessibilityRole="header">
              Last added to {scan.lastList.name}
            </Text>
            <View style={styles.lastRow}>
              <Sleeve uri={scan.lastAdded.thumb} carrier={carrierOf(scan.lastAdded.format)} vinylColor={vinylColor(scan.lastAdded.vinylText)} pictureDisc={isPictureDisc(scan.lastAdded.format)} size={40} />
              <View style={styles.fill}>
                <Text variant="titleMedium" numberOfLines={1}>{scan.lastAdded.title}</Text>
                <Text variant="bodyMedium" numberOfLines={1} style={muted}>{scan.lastAdded.artist}</Text>
              </View>
            </View>
          </View>
        )}
      </>
    );
  }

  return (
    <View style={[styles.fill, { backgroundColor: colors.surface }]}>
      <Appbar.Header mode="small">
        <Appbar.Content title="Scan" />
      </Appbar.Header>
      <ScrollView contentContainerStyle={styles.content}>{content}</ScrollView>
      <BarcodeDialog
        visible={scan.manual}
        onSubmit={(barcode) => {
          scan.setManual(false);
          scan.lookup(barcode);
        }}
        onDismiss={() => scan.setManual(false)}
      />
      <ListNameDialog visible={namingList} onSubmit={createList} onDismiss={() => setNamingList(false)} />
      <Snackbar
        key={shown?.key}
        visible={!!notice}
        onDismiss={scan.clearNotice}
        duration={shown?.duration ?? (action ? 5000 : 2500)}
        action={action}
        wrapperStyle={styles.snackbar}
      >
        {shown?.text}
      </Snackbar>
    </View>
  );
}

function ResultCard({ scan, onNewList }: { scan: ReturnType<typeof useScan>; onNewList: () => void }) {
  const { colors } = useTheme<AppTheme>();
  const largeType = useLargeType();
  const { settings } = useSettings();
  const { preview, status, targetList } = scan;
  if (!preview) return null;

  const muted = { color: colors.onSurfaceVariant };
  const format = formatLabel(preview.format, preview.formatQty);

  return (
    <View style={[styles.card, { backgroundColor: colors.surfaceContainerHighest }]}>
      <View style={[styles.head, largeType && styles.stacked]}>
        <Sleeve
          uri={preview.thumb}
          carrier={carrierOf(preview.format)} vinylColor={vinylColor(preview.vinylText)} pictureDisc={isPictureDisc(preview.format)}
          size={80}
          frog={settings.frogModeActive}
          placeholder={colors.surfaceContainer}
        />
        <View style={!largeType && styles.fill}>
          <Text variant="titleMedium">{preview.title}</Text>
          <Text variant="bodyMedium" style={muted}>
            {[preview.artist, preview.year].filter(Boolean).join(' · ')}
          </Text>
          <View style={styles.release}>
            {!!preview.catalogNumber && (
              <Text variant="bodySmall" style={[monoText, styles.shrink, muted]}>{preview.catalogNumber}</Text>
            )}
            {!!format && <FormatBox label={format} />}
          </View>
          {status && <StatusLine status={status} card wrap />}
        </View>
      </View>
      <View style={styles.actions}>
        <Button onPress={scan.dismiss}>Dismiss</Button>
        <SplitButton
          label={`Add to ${targetList.name}`}
          onPress={scan.add}
          lists={scan.lists}
          onSelectList={scan.setTargetList}
          onNewList={onNewList}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  fill: {
    flex: 1,
  },
  shrink: {
    flexShrink: 1,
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
  cameraButtons: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  stack: {
    position: 'absolute',
    top: 12,
    alignSelf: 'center',
    maxWidth: '90%',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
  },
  stackText: {
    color: '#ffffff',
  },
  cameraButton: {
    width: 48,
    height: 48,
    margin: 0,
    borderRadius: 24,
  },
  card: {
    marginTop: 12,
    padding: 16,
    borderRadius: 12,
  },
  outlined: {
    borderWidth: 1,
  },
  tokenText: {
    marginTop: 4,
  },
  tokenButton: {
    alignSelf: 'flex-end',
    marginTop: 16,
  },
  progress: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    columnGap: 12,
    marginTop: 24,
  },
  head: {
    flexDirection: 'row',
  },
  stacked: {
    flexDirection: 'column',
    rowGap: 12,
  },
  release: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: 6,
    marginBottom: 4,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    columnGap: 8,
    marginTop: 16,
  },
  last: {
    marginTop: 24,
    rowGap: 8,
  },
  lastRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  snackbar: {
    paddingBottom: 0,
  },
});
