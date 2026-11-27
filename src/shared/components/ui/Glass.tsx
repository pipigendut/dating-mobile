import React from 'react';
import { StyleProp, StyleSheet, Text, TextStyle, TouchableOpacity, TouchableOpacityProps, View, ViewProps, ViewStyle } from 'react-native';
import { font, glass } from '../../theme/theme';

/**
 * Controls that sit on top of a photo: translucent dark with white content,
 * the same in both themes so they read on any picture.
 */
export function GlassView({ style, ...props }: ViewProps) {
  return <View {...props} style={[styles.glass, style]} />;
}

interface GlassButtonProps extends TouchableOpacityProps {
  /** Diameter of a round button; with `width` it becomes a pill. */
  size?: number;
  width?: number;
  style?: StyleProp<ViewStyle>;
}

/** A round (or pill) frosted button. Give it an accessibilityLabel. */
export function GlassButton({ size = 44, width, style, children, ...props }: GlassButtonProps) {
  return (
    <TouchableOpacity
      accessibilityRole="button"
      activeOpacity={0.75}
      {...props}
      style={[styles.glass, styles.round, { width: width ?? size, height: size }, style]}
    >
      {children}
    </TouchableOpacity>
  );
}

/** A small label on a photo: distance, height, and the like. */
export function GlassChip({ icon, label, tone = 'glass', style, textStyle }: {
  icon?: React.ReactNode;
  label: string;
  /** "shared": something both people have in common, in brand red. */
  tone?: 'glass' | 'shared';
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
}) {
  return (
    <View style={[styles.chip, tone === 'shared' ? styles.shared : styles.glass, style]}>
      {icon}
      <Text style={[styles.chipText, textStyle]} numberOfLines={1}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  glass: {
    backgroundColor: glass.background,
    borderWidth: 1,
    borderColor: glass.border,
  },
  round: {
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chip: {
    height: 30,
    paddingHorizontal: 11,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  shared: {
    backgroundColor: 'rgba(220, 38, 38, 0.85)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.25)',
  },
  chipText: {
    ...font('semibold', 13),
    color: glass.content,
  },
});
