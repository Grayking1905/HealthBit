/**
 * HealthBit Design Tokens — Colors
 * Updated for the Modern Clean UI
 */

export const palette = {
  // Canvas background — very light gray
  canvasLight: '#F5F7FA',
  canvasDark: '#121212', // We focus on light mode but keep dark tokens

  // Accents
  primaryTeal: '#297262', // Floating tab, active icons, selected text
  lightMint: '#D5EAE4',
  optimalText: '#2E7969',
  optimalBg: '#E6F3F0',
  subOptimalText: '#FFFFFF',
  subOptimalBg: '#F66687', // Coral / Pink

  // Metric accent colors
  accentActivity: '#297262', // Re-use teal for activity
  accentHeart: '#F66687', // Re-use pink for heart

  // Ink — solid colors
  inkPrimaryLight: '#1E1F21',
  inkPrimaryDark: '#F2F3F7',
  inkSecondaryLight: '#6B7280',
  inkSecondaryDark: '#A6A9B8',

  white: '#FFFFFF',
  black: '#000000',
  transparent: 'transparent',
  
  // Borders
  borderLight: '#E5E7EB',
  borderDark: '#2D2D2D',
} as const;

export interface ThemeColors {
  canvas: string;
  cardBg: string;
  inkPrimary: string;
  inkSecondary: string;
  border: string;
  primary: string;
  // Specific semantic colors
  optimalBg: string;
  optimalText: string;
  subOptimalBg: string;
  subOptimalText: string;
}

export const lightColors: ThemeColors = {
  canvas: palette.canvasLight,
  cardBg: palette.white,
  inkPrimary: palette.inkPrimaryLight,
  inkSecondary: palette.inkSecondaryLight,
  border: palette.borderLight,
  primary: palette.primaryTeal,
  optimalBg: palette.optimalBg,
  optimalText: palette.optimalText,
  subOptimalBg: palette.subOptimalBg,
  subOptimalText: palette.subOptimalText,
};

export const darkColors: ThemeColors = {
  canvas: palette.canvasDark,
  cardBg: '#1E1E1E',
  inkPrimary: palette.inkPrimaryDark,
  inkSecondary: palette.inkSecondaryDark,
  border: palette.borderDark,
  primary: palette.primaryTeal,
  optimalBg: '#1A332E',
  optimalText: '#6EE7B7',
  subOptimalBg: '#831843',
  subOptimalText: '#FCA5A5',
};

// Map metric_type strings to their accent color
export const metricAccentMap: Record<string, string> = {
  heart_rate: palette.accentHeart,
  resting_heart_rate: palette.accentHeart,
  hrv: palette.accentHeart,
  steps: palette.primaryTeal,
  distance: palette.primaryTeal,
  calories: palette.primaryTeal,
  active_minutes: palette.primaryTeal,
  exercise: palette.primaryTeal,
  sleep: '#7C6FE0',
  spo2: palette.primaryTeal,
  blood_pressure: palette.accentHeart,
  weight: palette.primaryTeal,
};

export const meshGradient = [palette.primaryTeal, palette.lightMint, '#FFFFFF'];
