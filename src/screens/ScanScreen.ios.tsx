import React, { useEffect } from 'react';
import { AccessibilityInfo, ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { CameraView } from 'expo-camera';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { Color, Stack, router, useIsFocused } from 'expo-router';
import { SymbolView, type SFSymbol } from 'expo-symbols';
import { useSettings } from '../context/SettingsContext';
import { useCameraPermission } from '../hooks/useCameraPermission';
import { useScan } from '../hooks/useScan';
import { carrierOf, formatLabel, isPictureDisc, vinylColor } from '../services/format';
import { usePalette } from '../theme/palette';
import { monoText, useLargeType } from '../theme/type';
import FormatBox from '../components/FormatBox';
import ListPicker from '../components/ListPicker';
import PillButton from '../components/PillButton';
import ScanFrame from '../components/ScanFrame';
import Sleeve from '../components/Sleeve';
import StatusLine from '../components/StatusLine';
import { ListIcon } from '../components/icons';
import { promptBarcode, promptListName } from '../components/alerts';

const glass = isLiquidGlassAvailable();

export default function ScanScreen() {
  const palette = usePalette();
  const permission = useCameraPermission();
  const scan = useScan(useIsFocused());
  const { state, clearNotice } = scan;
  // A rejected key already shows an alert
  const notice = scan.notice?.tracker ? null : scan.notice;

  useEffect(() => {
    if (!notice) return;
    AccessibilityInfo.announceForAccessibility(notice.text);
    const timer = setTimeout(clearNotice, notice.duration ?? (notice.action ? 5000 : 2500));
    return () => clearTimeout(timer);
  }, [notice, clearNotice]);

  const enterBarcode = () => {
    scan.setManual(true);
    promptBarcode(scan.lookup, () => scan.setManual(false));
  };

  const muted = [styles.subheadline, { color: palette.muted }];

  let content: React.ReactNode;
  if (permission.status === 'loading') {
    content = <ActivityIndicator style={styles.fill} />;
  } else if (permission.status === 'denied') {
    content = (
      <View style={styles.denied}>
        <Text style={[styles.title, { color: palette.text }]} dynamicTypeRamp="title2" accessibilityRole="header">
          Camera Access Needed
        </Text>
        <Text style={[muted, styles.centered]} dynamicTypeRamp="subheadline">
          Scout uses the camera to read barcodes.
        </Text>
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
        <View style={[styles.camera, state === 'result' && styles.smallCamera]}>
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
              <Text style={[styles.footnote, styles.stackText]} dynamicTypeRamp="footnote">
                {scan.stack > 0 ? `Stack · ${scan.stack} Added to ${scan.lastList.name}` : 'Stack · Adds Every Scan'}
              </Text>
            </View>
          )}
          {scan.active && state === 'idle' && (
            <View style={styles.cameraButtons} pointerEvents="box-none">
              <CameraButton symbol="keyboard" label="Look up without scanning" onPress={enterBarcode} />
              <CameraButton
                symbol={scan.stack !== null ? 'square.stack.fill' : 'square.stack'}
                label={scan.stack !== null ? 'Stop scanning a stack' : 'Scan a stack'}
                on={scan.stack !== null}
                onPress={scan.toggleStack}
              />
              <CameraButton
                symbol={scan.torch ? 'flashlight.on.fill' : 'flashlight.off.fill'}
                label={scan.torch ? 'Turn off flashlight' : 'Turn on flashlight'}
                on={scan.torch}
                onPress={() => scan.setTorch(!scan.torch)}
              />
            </View>
          )}
        </View>
        {scan.settingsLoaded && !scan.hasToken && (
          <View style={styles.card}>
            <Text style={[styles.headline, { color: palette.text }]} dynamicTypeRamp="headline" accessibilityRole="header">
              No Discogs Token
            </Text>
            <Text style={[muted, styles.tokenText]} dynamicTypeRamp="subheadline">
              Barcodes are looked up on Discogs, which needs a personal access token.
            </Text>
            <PillButton
              title="Add Token"
              kind="filled"
              onPress={() => router.dismissTo({ pathname: '/settings', params: { focus: 'discogs' } })}
              style={styles.tokenButton}
            />
          </View>
        )}
        {state === 'looking_up' && (
          <View style={styles.message}>
            <ActivityIndicator size="small" color={palette.muted} />
            <Text style={muted} dynamicTypeRamp="subheadline">Looking up on Discogs</Text>
          </View>
        )}
        {notice && (
          <View style={styles.message}>
            <Text style={[muted, styles.centered]} dynamicTypeRamp="subheadline">{notice.text}</Text>
            {notice.action && (
              <Pressable
                onPress={() => {
                  clearNotice();
                  notice.action?.onPress();
                }}
                accessibilityRole="button"
                hitSlop={12}
                style={({ pressed }) => pressed && styles.pressed}
              >
                <Text style={[styles.subheadline, { color: palette.accentText }]} dynamicTypeRamp="subheadline">
                  {notice.action.label}
                </Text>
              </Pressable>
            )}
          </View>
        )}
        {state === 'result' && <ResultCard scan={scan} />}
        {state === 'idle' && scan.lastAdded && (
          <View style={styles.last}>
            <Text style={[styles.footnote, { color: palette.muted }]} dynamicTypeRamp="footnote" accessibilityRole="header">
              Last Added to {scan.lastList.name}
            </Text>
            <View style={styles.lastRow}>
              <Sleeve uri={scan.lastAdded.thumb} carrier={carrierOf(scan.lastAdded.format)} vinylColor={vinylColor(scan.lastAdded.vinylText)} pictureDisc={isPictureDisc(scan.lastAdded.format)} size={40} />
              <View style={styles.fill}>
                <Text style={[styles.headline, { color: palette.text }]} dynamicTypeRamp="headline" numberOfLines={1}>
                  {scan.lastAdded.title}
                </Text>
                <Text style={muted} dynamicTypeRamp="subheadline" numberOfLines={1}>{scan.lastAdded.artist}</Text>
              </View>
            </View>
          </View>
        )}
      </>
    );
  }

  return (
    <>
      <Stack.Screen options={{ title: 'Scan' }} />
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

interface CameraButtonProps {
  symbol: SFSymbol;
  label: string;
  on?: boolean;
  onPress: () => void;
}

function CameraButton({ symbol, label, on, onPress }: CameraButtonProps) {
  const icon = <SymbolView name={symbol} size={22} tintColor={on ? '#000000' : '#ffffff'} />;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityShowsLargeContentViewer
      accessibilityLargeContentTitle={label}
    >
      {glass ? (
        <GlassView isInteractive colorScheme="dark" tintColor={on ? '#ffffff' : undefined} style={styles.cameraButton}>
          {icon}
        </GlassView>
      ) : (
        <View style={[styles.cameraButton, { backgroundColor: on ? '#ffffff' : 'rgba(0, 0, 0, 0.55)' }]}>{icon}</View>
      )}
    </Pressable>
  );
}

function ResultCard({ scan }: { scan: ReturnType<typeof useScan> }) {
  const palette = usePalette();
  const largeType = useLargeType();
  const { settings } = useSettings();
  const { preview, status, targetList } = scan;
  if (!preview) return null;

  const format = formatLabel(preview.format, preview.formatQty);

  const createList = () => promptListName((name) => {
    const list = scan.addList(name);
    if (typeof list === 'string') return list;
    scan.setTargetList(list.id);
    return null;
  });

  return (
    <View style={styles.card}>
      <View style={[styles.head, largeType && styles.stacked]}>
        <Sleeve uri={preview.thumb} carrier={carrierOf(preview.format)} vinylColor={vinylColor(preview.vinylText)} pictureDisc={isPictureDisc(preview.format)} size={80} frog={settings.frogModeActive} />
        <View style={!largeType && styles.fill}>
          <Text style={[styles.name, { color: palette.text }]} dynamicTypeRamp="title3" accessibilityRole="header">
            {preview.title}
          </Text>
          <Text style={[styles.subheadline, { color: palette.muted }]} dynamicTypeRamp="subheadline">
            {[preview.artist, preview.year].filter(Boolean).join(' · ')}
          </Text>
          <View style={styles.release}>
            {!!preview.catalogNumber && (
              <Text style={[styles.footnote, monoText, styles.shrink, { color: palette.quiet }]} dynamicTypeRamp="footnote">
                {preview.catalogNumber}
              </Text>
            )}
            {!!format && <FormatBox label={format} />}
          </View>
          {status && <StatusLine status={status} card wrap />}
        </View>
      </View>
      <View style={styles.list}>
        <ListIcon size={22} color={palette.line} strokeWidth={1.7} />
        <Text style={[styles.body, { color: palette.text }]} dynamicTypeRamp="body">List</Text>
        <View style={styles.picker}>
          <ListPicker lists={scan.lists} selectedId={targetList.id} onSelect={scan.setTargetList} onNew={createList} />
        </View>
      </View>
      <View style={styles.buttons}>
        <PillButton title="Dismiss" kind="grey" onPress={scan.dismiss} style={styles.fill} />
        <PillButton title="Add" kind="filled" onPress={scan.add} style={styles.fill} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: Color.ios.systemGroupedBackground,
  },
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
  pressed: {
    opacity: 0.6,
  },
  title: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '700',
    textAlign: 'center',
  },
  name: {
    fontSize: 20,
    lineHeight: 25,
    fontWeight: '600',
  },
  headline: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '600',
  },
  body: {
    fontSize: 17,
    lineHeight: 22,
  },
  subheadline: {
    fontSize: 15,
    lineHeight: 20,
  },
  footnote: {
    fontSize: 13,
    lineHeight: 18,
  },
  denied: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    rowGap: 4,
  },
  deniedButton: {
    marginTop: 14,
  },
  camera: {
    height: 400,
    borderRadius: 26,
    borderCurve: 'continuous',
    overflow: 'hidden',
    backgroundColor: '#000000',
  },
  smallCamera: {
    height: 300,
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
    fontWeight: '600',
  },
  cameraButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    marginTop: 12,
    padding: 14,
    borderRadius: 26,
    borderCurve: 'continuous',
    backgroundColor: Color.ios.secondarySystemGroupedBackground,
  },
  tokenText: {
    marginTop: 2,
  },
  tokenButton: {
    alignSelf: 'flex-start',
    marginTop: 14,
  },
  message: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    columnGap: 8,
    marginTop: 22,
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
    marginBottom: 6,
  },
  list: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 10,
    marginTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Color.ios.separator,
  },
  picker: {
    flex: 1,
    alignItems: 'flex-end',
  },
  buttons: {
    flexDirection: 'row',
    columnGap: 8,
    marginTop: 4,
  },
  last: {
    marginTop: 22,
    rowGap: 8,
  },
  lastRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
