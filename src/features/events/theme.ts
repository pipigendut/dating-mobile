/**
 * An event's look in the app, built from its two colors (#RRGGBB). The same
 * contrast rules as the dashboard's preview: text is white or near-black,
 * whichever reads better.
 */

const HEX = /^#?([0-9a-f]{6})$/i;

function luminance(hex: string): number {
  const m = HEX.exec(hex.trim());
  if (!m) return 0;
  const channel = (i: number) => {
    const c = parseInt(m[1].slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(0) + 0.7152 * channel(2) + 0.0722 * channel(4);
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const LIGHT = '#FFFFFF';
const DARK = '#111827';

export function textOn(background: string): string {
  return contrast(background, LIGHT) >= contrast(background, DARK) ? LIGHT : DARK;
}

/** Mixes a color with white (amount > 0) or black (amount < 0). */
export function shade(hex: string, amount: number): string {
  const m = HEX.exec(hex.trim());
  if (!m) return hex;
  const target = amount > 0 ? 255 : 0;
  const t = Math.abs(amount);
  const out = [0, 2, 4].map((i) => {
    const c = parseInt(m[1].slice(i, i + 2), 16);
    return Math.round(c + (target - c) * t).toString(16).padStart(2, '0');
  });
  return `#${out.join('')}`.toUpperCase();
}

/** A #RRGGBB color at the given opacity, as rgba(). */
export function alpha(hex: string, opacity: number): string {
  const m = HEX.exec(hex.trim());
  if (!m) return hex;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16));
  return `rgba(${r},${g},${b},${opacity})`;
}

export interface EventTheme {
  primary: string;
  onPrimary: string;
  /** Primary tint behind something active (the current tab, a pill). */
  primarySoft: string;
  /**
   * Primary as text or an icon on the background or a card. An organizer can
   * pick a primary that barely shows there (yellow on white): then the text
   * color is used instead.
   */
  primaryText: string;
  /** Hairline in the onPrimary color, for outlines on a primary fill. */
  onPrimaryBorder: string;
  /** The page background (the secondary color). */
  background: string;
  /** Cards and the tab bar, a step from the background. */
  surface: string;
  text: string;
  textSecondary: string;
  border: string;
  /** Outline of a secondary button. */
  borderStrong: string;
  /** A faint neutral fill, for an inactive pill. */
  tint: string;
  success: string;
  successSoft: string;
  isDark: boolean;
}

/** Large text and icons need 3:1 (WCAG AA). */
const MIN_CONTRAST = 3;

export function eventTheme(primary: string, secondary: string): EventTheme {
  const text = textOn(secondary);
  const isDark = text === LIGHT;
  const surface = shade(secondary, isDark ? 0.08 : -0.03);
  const onPrimary = textOn(primary);
  const primaryReads = Math.min(contrast(primary, secondary), contrast(primary, surface)) >= MIN_CONTRAST;
  return {
    primary,
    onPrimary,
    primarySoft: alpha(primary, isDark ? 0.16 : 0.12),
    primaryText: primaryReads ? primary : text,
    onPrimaryBorder: alpha(onPrimary, 0.6),
    background: secondary,
    surface,
    text,
    textSecondary: isDark ? 'rgba(255,255,255,0.7)' : 'rgba(17,24,39,0.6)',
    border: isDark ? 'rgba(255,255,255,0.15)' : 'rgba(17,24,39,0.12)',
    borderStrong: isDark ? 'rgba(255,255,255,0.3)' : 'rgba(17,24,39,0.3)',
    tint: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(17,24,39,0.06)',
    success: isDark ? '#4ADE80' : '#15803D',
    successSoft: isDark ? 'rgba(74,222,128,0.16)' : 'rgba(21,128,61,0.12)',
    isDark,
  };
}
