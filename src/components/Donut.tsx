import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

export interface Slice {
  key: string;
  value: number;
  color: string;
}

function arc(cx: number, cy: number, r: number, a0: number, a1: number) {
  const x0 = cx + r * Math.cos(a0);
  const y0 = cy + r * Math.sin(a0);
  const x1 = cx + r * Math.cos(a1);
  const y1 = cy + r * Math.sin(a1);
  return `M${x0.toFixed(2)} ${y0.toFixed(2)}A${r} ${r} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
}

export function Donut({
  slices,
  size = 200,
  stroke = 26,
  track,
  center,
  caption,
  centerColor,
  captionColor,
}: {
  slices: Slice[];
  size?: number;
  stroke?: number;
  track: string;
  center: string;
  caption: string;
  centerColor: string;
  captionColor: string;
}) {
  const total = slices.reduce((s, x) => s + x.value, 0);
  const r = (size - stroke) / 2;
  const c = size / 2;
  const gap = slices.length > 1 ? 0.025 : 0;
  let a = -Math.PI / 2;

  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size}>
        <Circle cx={c} cy={c} r={r} stroke={track} strokeWidth={stroke} fill="none" />
        {total > 0 &&
          slices.map((s) => {
            const sweep = (s.value / total) * Math.PI * 2;
            const start = a;
            a += sweep;
            if (sweep >= Math.PI * 2 - 0.001) {
              return <Circle key={s.key} cx={c} cy={c} r={r} stroke={s.color} strokeWidth={stroke} fill="none" />;
            }
            if (sweep <= gap * 2) return null;
            return <Path key={s.key} d={arc(c, c, r, start + gap, start + sweep - gap)} stroke={s.color} strokeWidth={stroke} fill="none" />;
          })}
      </Svg>
      <View style={[StyleSheet.absoluteFill, styles.mid]} pointerEvents="none">
        <Text style={[styles.center, { color: centerColor }]} numberOfLines={1} adjustsFontSizeToFit>
          {center}
        </Text>
        <Text style={[styles.caption, { color: captionColor }]}>{caption}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  mid: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 36 },
  center: { fontSize: 30, fontWeight: '700', fontVariant: ['tabular-nums'] },
  caption: { fontSize: 13, marginTop: 2 },
});
