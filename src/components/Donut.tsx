import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { donutLabels, minLabelGap } from '@/lib/donut';
import type { CategoryIcon } from '@/lib/icons';
import { onColor } from '@/theme';
import { Icon } from './Icon';

export interface Slice {
  key: string;
  value: number;
  color: string;
  /** Shown in a small circle outside the ring, on a short line from the middle of the slice */
  icon?: CategoryIcon;
}

/** Space between the ring and a leader line, the line's length, and an icon circle's radius. */
const GAP = 3;
const LEAD = 10;
const BADGE = 12;
/** Room the icons take on every side of the ring. */
const ROOM = GAP + LEAD + BADGE * 2 + 2;

function arc(cx: number, cy: number, r: number, a0: number, a1: number) {
  const x0 = cx + r * Math.cos(a0);
  const y0 = cy + r * Math.sin(a0);
  const x1 = cx + r * Math.cos(a1);
  const y1 = cy + r * Math.sin(a1);
  return `M${x0.toFixed(2)} ${y0.toFixed(2)}A${r} ${r} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
}

/**
 * Ring chart of `slices`, `size` across, with a total in the middle. When slices have icons, each
 * gets a leader line out to a circle with its icon, both in its colour, and the chart grows by the
 * room they need. Icons too close together move apart; the smallest slices go without one.
 */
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
  const pad = slices.some((s) => s.icon) ? ROOM : 0;
  const full = size + pad * 2;
  const c = full / 2;
  const r = (size - stroke) / 2;
  const gap = slices.length > 1 ? 0.025 : 0;
  let a = -Math.PI / 2;

  // Icon circles sit just outside the ring, kept from touching each other.
  const ring = size / 2;
  const orbit = ring + GAP + LEAD + BADGE;
  const labels = pad
    ? donutLabels(
        slices.map((s) => s.value),
        { minGap: minLabelGap(orbit, BADGE, 3) },
      ).filter((l) => slices[l.index].icon)
    : [];
  const at = (radius: number, angle: number) => [c + radius * Math.cos(angle), c + radius * Math.sin(angle)] as const;

  return (
    <View style={{ width: full, height: full }}>
      <Svg width={full} height={full}>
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
        {labels.map((l) => {
          // Out from the slice's middle, then on to its circle, which may sit a little to the side.
          const [x0, y0] = at(ring + GAP, l.mid);
          const [x1, y1] = at(ring + GAP + 4, l.mid);
          const [x2, y2] = at(orbit - BADGE, l.angle);
          return (
            <Path
              key={slices[l.index].key}
              d={`M${x0.toFixed(2)} ${y0.toFixed(2)}L${x1.toFixed(2)} ${y1.toFixed(2)}L${x2.toFixed(2)} ${y2.toFixed(2)}`}
              stroke={slices[l.index].color}
              strokeWidth={1.5}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          );
        })}
      </Svg>
      {labels.map((l) => {
        const s = slices[l.index];
        const [x, y] = at(orbit, l.angle);
        return (
          <View
            key={s.key}
            pointerEvents="none"
            style={[styles.badge, { left: x - BADGE, top: y - BADGE, backgroundColor: s.color }]}
          >
            {s.icon && <Icon name={s.icon} size={15} color={onColor(s.color)} />}
          </View>
        );
      })}
      <View style={[styles.mid, { left: pad, top: pad, width: size, height: size }]} pointerEvents="none">
        <Text style={[styles.center, { color: centerColor }]} numberOfLines={1} adjustsFontSizeToFit>
          {center}
        </Text>
        <Text style={[styles.caption, { color: captionColor }]}>{caption}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  mid: { position: 'absolute', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 36 },
  center: { fontSize: 30, fontWeight: '700', fontVariant: ['tabular-nums'] },
  caption: { fontSize: 13, marginTop: 2 },
  badge: {
    position: 'absolute',
    width: BADGE * 2,
    height: BADGE * 2,
    borderRadius: BADGE,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
