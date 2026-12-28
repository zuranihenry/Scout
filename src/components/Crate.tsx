import React from 'react';
import { Platform } from 'react-native';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import { usePalette } from '../theme/palette';
import { carrierColors } from './Sleeve';

/** The drawing for an empty collection: a record crate with a CD and an LP leaning against it. */
export default function Crate() {
  const palette = usePalette();
  const colors = carrierColors(palette.dark);

  return (
    <Svg width={208} height={132} viewBox="0 0 208 132" accessible={false}>
      <G
        fill="none"
        strokeWidth={Platform.select({ ios: 1.7, default: 2 })}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <Path d="M6 127H202" stroke={palette.lineFaint} />
        <Path
          d="M69 86V67a2 2 0 0 1 2-2h9l2.2-6.4a2 2 0 0 1 1.9-1.4h12.8a2 2 0 0 1 1.9 1.4L101 65h14a2 2 0 0 1 2 2v19z"
          fill={palette.ground}
          stroke={palette.line}
        />
        <Path d="M87 61.5h9M76 72h34M76 78h22" stroke={palette.lineFaint} />
        <Rect x={61} y={84} width={64} height={42} rx={3} fill={palette.crate} stroke={palette.line} />
        <Rect x={81} y={95} width={24} height={8} rx={4} fill={palette.ground} stroke={palette.line} />
        <G transform="translate(54 126) rotate(11)">
          <Circle cx={-36.5} cy={-20} r={17} fill={colors.cdMirror} stroke={palette.line} />
          <Circle cx={-36.5} cy={-20} r={7} stroke={colors.cdRing} strokeWidth={1} />
          <Circle cx={-36.5} cy={-20} r={3.2} fill={palette.ground} stroke={palette.line} />
          <Rect x={-40} y={-40} width={40} height={40} rx={2.5} fill={palette.sleeve} stroke={palette.sleeveLine} />
          <Rect x={-7.2} y={-38.6} width={5.8} height={37.2} rx={1.2} fill={palette.accent} />
        </G>
        <G transform="translate(132 126) rotate(-11)">
          <Circle cx={51} cy={-28} r={26} fill={colors.vinyl} stroke={palette.line} />
          {[21.5, 17, 12.5].map((r) => (
            <Circle key={r} cx={51} cy={-28} r={r} stroke={colors.groove} strokeWidth={1} />
          ))}
          <Circle cx={51} cy={-28} r={8.5} fill={palette.accent} />
          <Rect x={0} y={-56} width={56} height={56} rx={2.5} fill={palette.sleeve} stroke={palette.sleeveLine} />
        </G>
      </G>
    </Svg>
  );
}
