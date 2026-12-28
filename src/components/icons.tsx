import React from 'react';
import Svg, { Path } from 'react-native-svg';

/** The star in front of a request. */
export function Star({ size, color }: { size: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 12 12" accessible={false}>
      <Path
        d="M6 1.6l1.33 2.72 3 .43-2.17 2.1.52 2.98L6 8.42 3.32 9.83l.52-2.98-2.17-2.1 3-.43z"
        fill={color}
        stroke={color}
        strokeWidth={0.9}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/** The divider card that stands for a list. */
export function ListIcon({ size, color, strokeWidth }: { size: number; color: string; strokeWidth: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" accessible={false}>
      <Path
        d="M3.5 20.5V11A1.5 1.5 0 0 1 5 9.5h4l1.3-4a1.4 1.4 0 0 1 1.3-1h3.1a1.4 1.4 0 0 1 1.3 1l1.3 4H19a1.5 1.5 0 0 1 1.5 1.5v9.5M7.5 14h9M7.5 18h9"
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
