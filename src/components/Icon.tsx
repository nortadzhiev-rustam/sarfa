import type { ColorValue } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import type { CategoryIcon } from '@/lib/icons';
import { categoryGlyph } from './categoryGlyphs';

export type IconName =
  | 'chart' | 'list' | 'tag' | 'plus' | 'left' | 'right' | 'down' | 'paste' | 'trash' | 'check' | 'close' | 'target' | 'calendar'
  | 'settings' | 'star' | 'lock' | 'repeat' | 'share' | 'download' | 'gauge' | 'camera' | 'receipt';

/** Small stroke icons drawn with react-native-svg, so the app needs no icon font. Category icons: categoryGlyphs.ts */
export function Icon({ name, size = 24, color }: { name: IconName | CategoryIcon; size?: number; color: ColorValue }) {
  const p = { stroke: color, strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
  const glyph = categoryGlyph(name);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {glyph?.d && <Path d={glyph.d} {...p} />}
      {glyph?.circles?.map(([cx, cy, r], i) => <Circle key={i} cx={cx} cy={cy} r={r} {...p} />)}
      {name === 'chart' && (
        <>
          <Circle cx={12} cy={12} r={8.5} {...p} />
          <Path d="M12 3.5V12l6 6" {...p} />
        </>
      )}
      {name === 'list' && <Path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" {...p} />}
      {name === 'tag' && (
        <>
          <Path d="M3.5 12.5V4.5a1 1 0 0 1 1-1h8l8 8-9 9z" {...p} />
          <Circle cx={8} cy={8} r={1.4} {...p} />
        </>
      )}
      {name === 'plus' && <Path d="M12 5v14M5 12h14" {...p} />}
      {name === 'left' && <Path d="M15 5l-7 7 7 7" {...p} />}
      {name === 'right' && <Path d="M9 5l7 7-7 7" {...p} />}
      {name === 'down' && <Path d="M5 9l7 7 7-7" {...p} />}
      {name === 'paste' && <Path d="M9 4h6v3H9zM7 5.5H5.5v15h13v-15H17M9 12h6M9 16h4" {...p} />}
      {name === 'trash' && <Path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" {...p} />}
      {name === 'check' && <Path d="M5 12.5l4.5 4.5L19 7.5" {...p} />}
      {name === 'close' && <Path d="M6 6l12 12M18 6L6 18" {...p} />}
      {name === 'calendar' && (
        <Path
          d="M5.5 5.5h13A1.5 1.5 0 0 1 20 7v12a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19V7a1.5 1.5 0 0 1 1.5-1.5zM4 10h16M8 3.5v4M16 3.5v4"
          {...p}
        />
      )}
      {name === 'target' && (
        <>
          <Circle cx={12} cy={12} r={8.5} {...p} />
          <Circle cx={12} cy={12} r={4.5} {...p} />
          <Circle cx={12} cy={12} r={0.8} {...p} />
        </>
      )}
      {name === 'settings' && (
        <>
          {/* An eight-tooth gear */}
          <Path d="M9.17 5.16 L10.44 4.77 L10.72 2.49 L13.28 2.49 L13.56 4.77 A7.4 7.4 0 0 1 14.83 5.16 L16.01 5.78 L17.82 4.37 L19.63 6.18 L18.22 7.99 A7.4 7.4 0 0 1 18.84 9.17 L19.23 10.44 L21.51 10.72 L21.51 13.28 L19.23 13.56 A7.4 7.4 0 0 1 18.84 14.83 L18.22 16.01 L19.63 17.82 L17.82 19.63 L16.01 18.22 A7.4 7.4 0 0 1 14.83 18.84 L13.56 19.23 L13.28 21.51 L10.72 21.51 L10.44 19.23 A7.4 7.4 0 0 1 9.17 18.84 L7.99 18.22 L6.18 19.63 L4.37 17.82 L5.78 16.01 A7.4 7.4 0 0 1 5.16 14.83 L4.77 13.56 L2.49 13.28 L2.49 10.72 L4.77 10.44 A7.4 7.4 0 0 1 5.16 9.17 L5.78 7.99 L4.37 6.18 L6.18 4.37 L7.99 5.78 A7.4 7.4 0 0 1 9.17 5.16Z" {...p} />
          <Circle cx={12} cy={12} r={3} {...p} />
        </>
      )}
      {name === 'star' && <Path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z" {...p} />}
      {name === 'lock' && <Path d="M5.5 11h13v9.5h-13zM8 11V8a4 4 0 0 1 8 0v3M12 15v2" {...p} />}
      {name === 'repeat' && <Path d="M17 3l3 3-3 3M4 11.5V10a4 4 0 0 1 4-4h12M7 21l-3-3 3-3M20 12.5V14a4 4 0 0 1-4 4H4" {...p} />}
      {name === 'share' && <Path d="M12 15V3.5M7.5 8L12 3.5 16.5 8M5 12v8.5h14V12" {...p} />}
      {name === 'download' && <Path d="M12 3.5V15M7.5 10.5L12 15l4.5-4.5M5 12v8.5h14V12" {...p} />}
      {name === 'gauge' && <Path d="M4 17a8 8 0 1 1 16 0M12 17l4-5M3.5 17h17" {...p} />}
      {name === 'camera' && (
        <>
          <Path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2.2l1.5-2.5h5.6L16.3 7h2.2A1.5 1.5 0 0 1 20 8.5v10a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5z" {...p} />
          <Circle cx={12} cy={13.5} r={3.5} {...p} />
        </>
      )}
      {name === 'receipt' && <Path d="M6 3h12v18l-2-1.5-2 1.5-2-1.5-2 1.5-2-1.5L6 21zM9 8h6M9 12h6M9 16h3" {...p} />}
    </Svg>
  );
}
