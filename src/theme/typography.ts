/**
 * HealthBit Design Tokens — Typography
 * Source: docs/frontend.md §1.2
 *
 * - Display: General Sans (falls back to system) for headlines, health score
 * - Body: System font (SF Pro iOS / Roboto Android) for labels, descriptions
 * - Data: JetBrains Mono (falls back to monospace) for vital numbers
 */

import { Platform, type TextStyle } from 'react-native';

const systemFont = Platform.select({
  ios: 'System',
  android: 'Roboto',
  default: 'System',
});

// Until custom fonts are bundled, use system fallbacks
const displayFont = systemFont;
const dataFont = Platform.select({
  ios: 'Menlo',
  android: 'monospace',
  default: 'monospace',
});

export const typography = {
  /** Health score number — 32/40 */
  displayLarge: {
    fontFamily: displayFont,
    fontSize: 32,
    lineHeight: 40,
    fontWeight: '700',
  } as TextStyle,

  /** Screen titles — 24/32 */
  displayMedium: {
    fontFamily: displayFont,
    fontSize: 24,
    lineHeight: 32,
    fontWeight: '600',
  } as TextStyle,

  /** Section headers — 20/28 */
  displaySmall: {
    fontFamily: displayFont,
    fontSize: 20,
    lineHeight: 28,
    fontWeight: '600',
  } as TextStyle,

  /** Body text — 17/24 */
  body: {
    fontFamily: systemFont,
    fontSize: 17,
    lineHeight: 24,
    fontWeight: '400',
  } as TextStyle,

  /** Body bold */
  bodyBold: {
    fontFamily: systemFont,
    fontSize: 17,
    lineHeight: 24,
    fontWeight: '600',
  } as TextStyle,

  /** Small body — 15/20 */
  bodySmall: {
    fontFamily: systemFont,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '400',
  } as TextStyle,

  /** Captions — 13/18 */
  caption: {
    fontFamily: systemFont,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '400',
  } as TextStyle,

  /** Hero metric numbers — 28/32 */
  dataLarge: {
    fontFamily: dataFont,
    fontSize: 28,
    lineHeight: 32,
    fontWeight: '700',
  } as TextStyle,

  /** Inline metric numbers — 15/20 */
  dataSmall: {
    fontFamily: dataFont,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600',
  } as TextStyle,

  /** Button text — 16/20 */
  button: {
    fontFamily: systemFont,
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '600',
  } as TextStyle,
} as const;
