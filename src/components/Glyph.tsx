import Svg, { Circle, Path, Rect } from 'react-native-svg';

type Shape = { d: string } | { c: [number, number, number] } | { r: [number, number, number, number, number] };

const GLYPHS = {
  bowl: [{ d: 'M14 50h72a36 36 0 0 1-72 0z' }, { d: 'M56 12l24 32M67 9l21 29' }, { d: 'M33 40c-6-8 6-12 0-20M47 40c-6-8 6-12 0-20' }],
  slice: [{ d: 'M18 22Q50 8 82 22L50 90Z' }, { c: [44, 36, 5] }, { c: [60, 44, 5] }, { c: [50, 60, 4] }],
  burger: [{ d: 'M18 46a32 24 0 0 1 64 0z' }, { d: 'M14 56h72M18 66h64' }, { d: 'M20 74h60a8 8 0 0 1-8 10H28a8 8 0 0 1-8-10z' }],
  skewer: [{ d: 'M12 88L88 12' }, { c: [32, 68, 10] }, { c: [50, 50, 10] }, { c: [68, 32, 10] }],
  cup: [{ d: 'M26 32h48M30 32l5 54h30l5-54' }, { d: 'M54 32l8-22h10' }, { d: 'M33 52h34' }],
  taco: [{ d: 'M12 72a38 38 0 0 1 76 0z' }, { d: 'M20 60q5-9 10 0t10 0t10 0t10 0t10 0' }],
  popcorn: [{ d: 'M28 46h44l-6 42H34z' }, { d: 'M43 46l2 42M57 46l-2 42' }, { d: 'M28 46a9 9 0 0 1 8-14 10 10 0 0 1 14-8 10 10 0 0 1 14 8 9 9 0 0 1 8 14' }],
  star: [{ d: 'M50 12l11 23 25 3-18 17 5 25-23-13-23 13 5-25-18-17 25-3z' }],
  heart: [{ d: 'M50 86L18 54a18 18 0 0 1 32-24 18 18 0 0 1 32 24z' }],
  ghost: [{ d: 'M26 86V44a24 24 0 0 1 48 0v42l-8-8-8 8-8-8-8 8-8-8z' }, { c: [40, 46, 3] }, { c: [60, 46, 3] }],
  bolt: [{ d: 'M56 10L22 56h24l-6 34 36-48H52z' }],
  mountain: [{ d: 'M8 82L38 34l16 22 12-16 26 42z' }, { c: [74, 22, 8] }],
  wave: [{ c: [68, 30, 12] }, { d: 'M8 62q10-10 20 0t20 0t20 0t20 0M8 80q10-10 20 0t20 0t20 0t20 0' }],
  mic: [{ d: 'M40 14h20v36a10 10 0 0 1-20 0z' }, { d: 'M28 46a22 22 0 0 0 44 0M50 68v18M36 86h28' }],
  dice: [{ r: [18, 18, 64, 64, 12] }, { c: [36, 36, 4] }, { c: [64, 64, 4] }, { c: [50, 50, 4] }, { c: [64, 36, 4] }, { c: [36, 64, 4] }],
  lantern: [{ d: 'M42 12h16M50 12v8' }, { d: 'M34 26h32l-4 50H38z' }, { d: 'M30 26h40M32 76h36M50 82v8' }],
  spark: [{ d: 'M50 12v22M50 66v22M12 50h22M66 50h22M24 24l14 14M62 62l14 14M76 24L62 38M38 62L24 76' }],
} satisfies Record<string, Shape[]>;

export type GlyphName = keyof typeof GLYPHS;

type Props = { name: GlyphName; size: number; color: string; strokeWidth?: number };

export function Glyph({ name, size, color, strokeWidth = 6 }: Props) {
  const stroke = { stroke: color, strokeWidth, fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" accessibilityElementsHidden importantForAccessibility="no">
      {(GLYPHS[name] as Shape[]).map((s, i) => {
        if ('d' in s) return <Path key={i} d={s.d} {...stroke} />;
        if ('c' in s) return <Circle key={i} cx={s.c[0]} cy={s.c[1]} r={s.c[2]} {...stroke} />;
        return <Rect key={i} x={s.r[0]} y={s.r[1]} width={s.r[2]} height={s.r[3]} rx={s.r[4]} {...stroke} />;
      })}
    </Svg>
  );
}

/** Solid icons for the swipe buttons. */
export function ActionIcon({ kind, size, color }: { kind: 'nope' | 'yes' | 'must'; size: number; color: string }) {
  if (kind === 'nope') {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Path d="M6 6l12 12M18 6L6 18" stroke={color} strokeWidth={3.4} strokeLinecap="round" />
      </Svg>
    );
  }
  const d =
    kind === 'yes'
      ? 'M12 21l-8.2-8a5.2 5.2 0 0 1 8.2-6.3 5.2 5.2 0 0 1 8.2 6.3z'
      : 'M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z';
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d={d} fill={color} />
    </Svg>
  );
}
