/**
 * HealthBit Design Tokens — Spacing, Radii, Shadows
 */

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 40,
  xxxl: 56,
} as const;

export const radii = {
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32, // Very round corners like the reference
  pill: 999,
} as const;

// Soft, diffuse shadows for the clean floating card look
export const shadows = {
  card: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.04,
    shadowRadius: 20,
    elevation: 3,
  },
  fab: {
    shadowColor: '#297262',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 6,
  }
} as const;
