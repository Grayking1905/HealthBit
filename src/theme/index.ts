/**
 * HealthBit Theme — Unified re-export + useTheme hook
 */

import { useColorScheme } from 'react-native';
import {
  palette,
  lightColors,
  darkColors,
  metricAccentMap,
  type ThemeColors,
} from './colors';
import { typography } from './typography';
import { radii, shadows, spacing } from './spacing';

export interface Theme {
  isDark: boolean;
  colors: ThemeColors;
  palette: typeof palette;
  typography: typeof typography;
  radii: typeof radii;
  shadows: typeof shadows;
  spacing: typeof spacing;
  metricAccentMap: typeof metricAccentMap;
}

export function useTheme(): Theme {
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';

  return {
    isDark,
    // Force light mode colors for now to match the reference punchy aesthetic
    colors: lightColors, 
    palette,
    typography,
    radii,
    shadows,
    spacing,
    metricAccentMap,
  };
}

export { palette, lightColors, darkColors, metricAccentMap, meshGradient } from './colors';
export { typography } from './typography';
export { radii, shadows, spacing } from './spacing';
