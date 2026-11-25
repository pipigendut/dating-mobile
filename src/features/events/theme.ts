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

export interface EventTheme {
  primary: string;
  onPrimary: string;
  /** The page background (the secondary color). */
  background: string;
  /** Cards and the tab bar, a step from the background. */
  surface: string;
  text: string;
  textSecondary: string;
  border: string;
  isDark: boolean;
}

export function eventTheme(primary: string, secondary: string): EventTheme {
  const text = textOn(secondary);
  const isDark = text === LIGHT;
  return {
    primary,
    onPrimary: textOn(primary),
    background: secondary,
    surface: shade(secondary, isDark ? 0.08 : -0.03),
    text,
    textSecondary: isDark ? 'rgba(255,255,255,0.7)' : 'rgba(17,24,39,0.6)',
    border: isDark ? 'rgba(255,255,255,0.15)' : 'rgba(17,24,39,0.12)',
    isDark,
  };
}
