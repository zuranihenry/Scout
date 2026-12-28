import React from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';
import { groupBarcode } from '../services/barcode';
import { monoText } from '../theme/type';

const HEIGHT = 84;

/** The frame over the camera image, with the digits of the barcode once it has been read. */
export default function ScanFrame({ found, digits }: { found: boolean; digits: string | null }) {
  return (
    <View style={[StyleSheet.absoluteFill, styles.overlay]} pointerEvents="none">
      <View style={[styles.frame, found && styles.found]} />
      {!!digits && (
        <Text style={styles.digits} maxFontSizeMultiplier={1.3}>
          {groupBarcode(digits)}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  frame: {
    width: 126,
    height: HEIGHT,
    borderWidth: 2.5,
    borderRadius: 14,
    borderColor: 'rgba(255, 255, 255, 0.95)',
    // Dims the image around the frame
    boxShadow: '0 0 0 600px rgba(0, 0, 0, 0.22)',
  },
  found: {
    borderColor: '#30d158',
  },
  digits: {
    ...monoText,
    position: 'absolute',
    top: '50%',
    marginTop: HEIGHT / 2 + 6,
    paddingVertical: 2,
    paddingHorizontal: 9,
    borderRadius: Platform.select({ ios: 11, default: 12 }),
    overflow: 'hidden',
    fontSize: Platform.select({ ios: 13, default: 14 }),
    lineHeight: Platform.select({ ios: 18, default: 20 }),
    fontWeight: Platform.select({ ios: '600', default: '500' }),
    color: '#ffffff',
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
  },
});
