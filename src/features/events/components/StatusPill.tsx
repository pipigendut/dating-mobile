import React from 'react';
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';

import { font } from '../../../shared/theme/theme';

/** An event status ("Happening now") or an invitation state, as a small pill. */
export default function StatusPill({
  label,
  color,
  dotColor,
  withDot = true,
  style,
}: {
  label: string;
  /** Text color, and the dot's unless dotColor is given. */
  color: string;
  dotColor?: string;
  withDot?: boolean;
  /** Background or outline. */
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.pill, style]}>
      {withDot && <View style={[styles.dot, { backgroundColor: dotColor ?? color }]} />}
      <Text style={[styles.text, { color }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    height: 28,
    paddingHorizontal: 11,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
  },
  dot: { width: 7, height: 7, borderRadius: 999 },
  text: { ...font('extrabold', 12) },
});
