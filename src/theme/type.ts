import { Platform, useWindowDimensions } from 'react-native';
import type { TextStyle } from 'react-native';

const rowSize = Platform.select({ ios: 13, default: 12 });

export const mono = Platform.select({ ios: 'ui-monospace', default: 'Roboto Mono' });

export const monoText: TextStyle = {
  fontFamily: mono,
  fontVariant: ['tabular-nums'],
  letterSpacing: 0,
};

export const rowText: TextStyle = {
  fontSize: rowSize,
  lineHeight: 20,
  letterSpacing: Platform.select({ ios: -0.08, default: 0.2 }),
};

// The tag takes its height from this line height
export const tagText: TextStyle = {
  ...rowText,
  lineHeight: Platform.select({ ios: 20, default: 18.5 }),
};

export const trackerWeight = Platform.select<'600' | '500'>({ ios: '600', default: '500' });

export const formatText: TextStyle = {
  fontFamily: mono,
  fontSize: 11,
  lineHeight: 16,
  fontWeight: Platform.select({ ios: '600', default: '500' }),
  letterSpacing: Platform.select({ ios: 0.3, default: 0.5 }),
};

export const formatRadius = Platform.select({ ios: 3, default: 4 });

// From this font scale on, the status line moves below the cover
export const LARGE_TYPE = Platform.select({ ios: 1.7, default: 1.5 });

export function useLargeType(): boolean {
  return useWindowDimensions().fontScale >= LARGE_TYPE;
}

export function useEm(): number {
  return rowSize * useWindowDimensions().fontScale;
}
