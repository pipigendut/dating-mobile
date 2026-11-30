import React from 'react';
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';

import { font } from '../../../shared/theme/theme';

/** The dot of an event that is happening now, the same in both themes. */
export const LIVE_DOT = '#22C55E';

/** An event status ("Happening now") or an invitation state, as a small pill. */
export default function StatusPill({
  label,
  color,
  dotColor,
  withDot = true,
  live = false,
  style,
}: {
  label: string;
  /** Text color, and the dot's unless dotColor is given. */
  color: string;
  dotColor?: string;
  withDot?: boolean;
  /** The event is happening now: the dot turns green, with a light ring to stand out on any color. */
  live?: boolean;
  /** Background or outline. */
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.pill, style]}>
      {withDot && <View style={[styles.dot, live ? styles.live : { backgroundColor: dotColor ?? color }]} />}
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
  live: {
    width: 9,
    height: 9,
    backgroundColor: LIVE_DOT,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.85)',
  },
  text: { ...font('extrabold', 12) },
});
