import type { ColorValue } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

export type IconName =
  | 'chart' | 'list' | 'tag' | 'plus' | 'left' | 'right' | 'down' | 'paste' | 'trash' | 'check' | 'close' | 'target' | 'calendar';

/** Small stroke icons drawn with react-native-svg, so the app needs no icon font. */
export function Icon({ name, size = 24, color }: { name: IconName; size?: number; color: ColorValue }) {
  const p = { stroke: color, strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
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
    </Svg>
  );
}
