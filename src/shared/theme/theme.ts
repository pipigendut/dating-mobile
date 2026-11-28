import { TextStyle } from 'react-native';

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

export const radius = {
  card: 28,
  section: 22,
  control: 16,
  pill: 999,
} as const;

export interface Colors {
  /** Brand red: buttons, the like action, active navigation. */
  primary: string;
  /** Red tint behind something active (the current tab). */
  primarySoft: string;
  /** Red that reads well as text on the background. */
  primaryText: string;
  background: string;
  /** Cards, list rows, inputs. */
  surface: string;
  /** Something raised on a surface: chips, their bubbles, secondary buttons. */
  surface2: string;
  text: string;
  textSecondary: string;
  border: string;
  white: string;
  card: string;
  error: string;
  success: string;
  /** "Active now" and the online dot. */
  online: string;
  /** Crush. */
  crush: string;
  /** Rewind, boosts, premium. */
  amber: string;
  /** Tints behind an icon in its colour, and crush blue that reads as an icon on a surface. */
  amberSoft: string;
  crushSoft: string;
  crushText: string;
  successSoft: string;
  /** Dims the screen behind a sheet. */
  scrim: string;
  /** The floating navigation bar. */
  tabBar: string;
}

/** Dark, the photo first: the default look. */
export const darkColors: Colors = {
  primary: '#DC2626',
  primarySoft: 'rgba(220, 38, 38, 0.16)',
  primaryText: '#F87171',
  background: '#0F1013',
  surface: '#1C1D22',
  surface2: '#26272D',
  text: '#FFFFFF',
  textSecondary: '#A3A6AE',
  border: 'rgba(255, 255, 255, 0.08)',
  white: '#FFFFFF',
  card: '#1C1D22',
  error: '#F87171',
  success: '#22C55E',
  online: '#22C55E',
  crush: '#2563EB',
  amber: '#FCD34D',
  amberSoft: 'rgba(252, 211, 77, 0.14)',
  crushSoft: 'rgba(37, 99, 235, 0.2)',
  crushText: '#60A5FA',
  successSoft: 'rgba(34, 197, 94, 0.16)',
  scrim: 'rgba(8, 9, 11, 0.62)',
  tabBar: '#1C1D22',
};

export const lightColors: Colors = {
  primary: '#DC2626',
  primarySoft: 'rgba(220, 38, 38, 0.10)',
  primaryText: '#B91C1C',
  background: '#F6F5F3',
  surface: '#FFFFFF',
  surface2: '#ECEAE6',
  text: '#17181C',
  textSecondary: '#5B5F6B',
  border: '#E8E5E1',
  white: '#FFFFFF',
  card: '#FFFFFF',
  error: '#DC2626',
  success: '#15803D',
  online: '#15803D',
  crush: '#2563EB',
  amber: '#B45309',
  amberSoft: 'rgba(180, 83, 9, 0.12)',
  crushSoft: 'rgba(37, 99, 235, 0.12)',
  crushText: '#2563EB',
  successSoft: 'rgba(21, 128, 61, 0.12)',
  scrim: 'rgba(23, 24, 28, 0.45)',
  tabBar: '#FFFFFF',
};

/**
 * Controls that sit on a photo look the same in both themes: frosted dark
 * with white content.
 */
export const glass = {
  background: 'rgba(23, 24, 28, 0.42)',
  border: 'rgba(255, 255, 255, 0.22)',
  content: '#FFFFFF',
  contentSecondary: 'rgba(255, 255, 255, 0.85)',
} as const;

/** The verified badge, the same in both themes. */
export const VERIFIED_BLUE = '#2563EB';

/** Plus Jakarta Sans, loaded in App.tsx. A custom font needs one family per weight. */
export const fonts = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  extrabold: 'PlusJakartaSans_800ExtraBold',
} as const;

type Weight = keyof typeof fonts;

/** A text style in Plus Jakarta Sans. */
export const font = (weight: Weight, size: number, lineHeight?: number): TextStyle => ({
  fontFamily: fonts[weight],
  fontSize: size,
  ...(lineHeight ? { lineHeight } : {}),
});
