import React, { memo, useMemo } from 'react';
import { View, Image, Platform, StyleSheet } from 'react-native';
import Svg, { Circle, ClipPath, G, Image as SvgImage, Path, Rect } from 'react-native-svg';
import { usePalette } from '../theme/palette';
import type { Carrier } from '../services/format';

const frogGifs = [
  require('../../assets/frogs/frog1.gif'),
  require('../../assets/frogs/frog2.gif'),
  require('../../assets/frogs/frog3.gif'),
  require('../../assets/frogs/frog4.gif'),
  require('../../assets/frogs/frog5.gif'),
  require('../../assets/frogs/frog6.gif'),
  require('../../assets/frogs/frog7.gif'),
];

type Size = 40 | 56 | 80;

const RADIUS = { 40: 6, 56: 8, 80: 10 };

// How far a CD sticks out of the small covers, and the room they keep up to the text
const PEEK = Platform.select({ ios: { 40: 11, 56: 15 }, default: { 40: 9, 56: 13 } });
const ROOM = Platform.select({ ios: { 40: 23, 56: 27 }, default: { 40: 17, 56: 23 } });

// Diameter of the discs as a share of the cover
const DISC = { cd: 0.893, cdmini: 0.61, vinyl: 0.964, vinyl7: 0.75 };

const ANDROID = Platform.OS === 'android';

export function carrierColors(dark: boolean) {
  const pale = ANDROID && !dark;
  return {
    cd: pale ? '#aab0ba' : '#d6d9df',
    cdMirror: pale ? '#c3c8d0' : '#e6e8ec',
    cdRing: pale ? '#878e9a' : '#b4b8c0',
    vinyl: dark ? (ANDROID ? '#121214' : '#2c2c2e') : '#1c1c1e',
    groove: dark ? (ANDROID ? '#2b2b2f' : '#48484a') : '#303033',
    label: '#e3d5b0',
    spindle: '#0c0c0d',
    cassette: dark ? '#8e8e93' : '#55555a',
    cassetteWindow: dark ? '#b6b6bb' : '#7b7b81',
  };
}

function shade(hex: string, to: number, amount: number): string {
  const mix = (at: number) => Math.round(parseInt(hex.slice(at, at + 2), 16) * (1 - amount) + to * amount);
  return `rgb(${mix(1)}, ${mix(3)}, ${mix(5)})`;
}

function isLight(hex: string): boolean {
  const part = (at: number) => parseInt(hex.slice(at, at + 2), 16);
  return 0.299 * part(1) + 0.587 * part(3) + 0.114 * part(5) > 150;
}

/** Width of a cover with the room next to it, where the text starts. It is the same for every carrier. */
export function sleeveWidth(size: Size): number {
  return size + (size === 80 ? 0.53 * size + 12 : ROOM[size]);
}

function circle(cx: number, cy: number, r: number) {
  return `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
}

function roundRect(x: number, y: number, w: number, h: number, r: number) {
  return `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}`
    + `h${2 * r - w}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - h}a${r} ${r} 0 0 1 ${r} ${-r}Z`;
}

interface Props {
  uri?: string;
  carrier: Carrier;
  size: Size;
  radius?: number;
  frog?: boolean;
  edge?: string;
  placeholder?: string;
  vinylColor?: string;
  pictureDisc?: boolean;
}

function Sleeve({ uri, carrier, size, radius = RADIUS[size], frog, edge, placeholder, vinylColor, pictureDisc }: Props) {
  const palette = usePalette();
  const frogIndex = useMemo(() => Math.floor(Math.random() * frogGifs.length), []);
  const colors = carrierColors(palette.dark);
  if (vinylColor) {
    const light = isLight(vinylColor);
    colors.vinyl = vinylColor;
    colors.groove = light ? shade(vinylColor, 0, 0.2) : shade(vinylColor, 255, 0.22);
    // A pale record would swallow the paper label
    if (light) colors.label = '#3a3a3c';
  }
  const line = edge ?? palette.edge;

  const cassette = carrier === 'cassette';
  const vinyl = carrier === 'vinyl' || carrier === 'vinyl7';
  const w = carrier === 'none' ? 0 : size * (cassette ? 0.571 : DISC[carrier]);
  const h = cassette ? size * 0.893 : w;
  const peek = size === 80 ? 0.55 * w : PEEK[size] + (vinyl ? 2 : 0);
  const left = size + peek - w;
  // Rounded down to whole pixels, the drawing would lose the edge of the disc
  const width = size + peek + 1;
  const top = (size - h) / 2;
  const R = w / 2;
  const cx = left + R;
  const cy = size / 2;

  const ring = (from: number, to: number, color: string) => (
    <Circle cx={cx} cy={cy} r={(R * (from + to)) / 2} stroke={color} strokeWidth={R * (to - from)} fill="none" />
  );
  // The grooves keep their distance at every size
  const grooves = (from: number, to: number) => {
    let d = '';
    for (let r = R * from + 1.5; r < R * to; r += 3) d += circle(cx, cy, r);
    return <Path d={d} stroke={colors.groove} strokeWidth={vinylColor ? 0.8 : 0.6} fill="none" />;
  };
  const rim = <Circle cx={cx} cy={cy} r={R - 0.5} stroke={line} fill="none" />;

  const eye = size * 0.08;
  const windowR = size * 0.125;
  const eyeX = size * 1.04;
  const eyes = circle(eyeX, top + 0.3 * h, eye) + circle(eyeX, top + 0.7 * h, eye);

  const source = frog ? frogGifs[frogIndex] : uri ? { uri } : null;
  // A picture disc carries the artwork, which is nearly always the cover
  const picture = pictureDisc && !frog && uri && (
    <>
      <SvgImage href={{ uri }} x={left} y={top} width={w} height={w} preserveAspectRatio="xMidYMid slice" clipPath="url(#disc)" />
      {rim}
    </>
  );

  return (
    <View style={{ width: sleeveWidth(size), height: size }}>
      {carrier !== 'none' && (
        <Svg width={width} height={size} accessible={false}>
          <ClipPath id="clip">
            <Path d={`M0 0H${width}V${size}H0Z${roundRect(0, 0, size, size, radius)}`} clipRule="evenodd" />
          </ClipPath>
          <ClipPath id="disc">
            <Path d={circle(cx, cy, R) + (carrier === 'vinyl7' ? circle(cx, cy, R * 0.22) : '')} clipRule="evenodd" />
          </ClipPath>
          {/* An empty cover is translucent, so nothing is drawn under it */}
          <G clipPath="url(#clip)">
            {carrier === 'cd' || carrier === 'cdmini' ? (
              <>
                {ring(0.125, 1, colors.cdRing)}
                {ring(0.156, 0.36, colors.cdMirror)}
                {ring(0.396, 0.935, colors.cd)}
                {rim}
              </>
            ) : carrier === 'vinyl' ? (
              <>
                <Circle cx={cx} cy={cy} r={R} fill={colors.vinyl} />
                {picture || (
                  <>
                    {grooves(0.43, 0.95)}
                    <Circle cx={cx} cy={cy} r={R * 0.324} fill={colors.label} />
                    {(palette.dark || vinylColor) && rim}
                  </>
                )}
                <Circle cx={cx} cy={cy} r={R * 0.024} fill={colors.spindle} />
              </>
            ) : carrier === 'vinyl7' ? (
              <>
                {ring(0.22, 1, colors.vinyl)}
                {picture || (
                  <>
                    {ring(0.22, 0.49, colors.label)}
                    {grooves(0.605, 0.935)}
                    {(palette.dark || vinylColor) && rim}
                  </>
                )}
              </>
            ) : (
              <>
                <Path d={roundRect(left, top, w, h, size * 0.054) + eyes} fill={colors.cassette} fillRule="evenodd" />
                <Path
                  d={roundRect(eyeX - windowR, top + 0.3 * h - windowR, 2 * windowR, 0.4 * h + 2 * windowR, windowR) + eyes}
                  fill={colors.cassetteWindow}
                  fillRule="evenodd"
                />
                <Rect x={left + 0.5} y={top + 0.5} width={w - 1} height={h - 1} rx={size * 0.054 - 0.5} stroke={line} fill="none" />
              </>
            )}
          </G>
        </Svg>
      )}
      <View style={[styles.cover, { width: size, height: size, borderRadius: radius, backgroundColor: placeholder ?? palette.placeholder }]}>
        {source && <Image source={source} style={{ width: size, height: size, borderRadius: radius }} />}
        <View style={[StyleSheet.absoluteFill, styles.coverEdge, { borderRadius: radius }]} />
      </View>
    </View>
  );
}

export default memo(Sleeve);

const styles = StyleSheet.create({
  cover: {
    position: 'absolute',
    boxShadow: '1px 0 2px rgba(0, 0, 0, 0.22)',
  },
  coverEdge: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(0, 0, 0, 0.18)',
  },
});
