import React from 'react';
import { StyleSheet, Text, TouchableOpacity } from 'react-native';

import { useTheme } from '../../../shared/hooks/useTheme';
import { font } from '../../../shared/theme/theme';

/**
 * A pill to filter events: filled when on. As a "button" (the list's
 * shortcuts) it reports selected; as a "radio" (one choice in a group of the
 * filter sheet) it reports checked.
 */
export function FilterChip({ label, on, onPress, icon, role = 'button' }: {
  label: string;
  on: boolean;
  onPress: () => void;
  icon?: React.ReactNode;
  role?: 'button' | 'radio';
}) {
  const { colors } = useTheme();
  return (
    <TouchableOpacity
      onPress={onPress}
      style={[styles.chip, on ? { backgroundColor: colors.text, borderColor: colors.text } : { backgroundColor: colors.surface, borderColor: colors.border }]}
      accessibilityRole={role}
      accessibilityState={role === 'radio' ? { checked: on } : { selected: on }}
    >
      {icon}
      <Text style={[styles.chipText, { color: on ? colors.background : colors.text }]}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  chip: { height: 36, paddingHorizontal: 13, borderRadius: 999, borderWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 6 },
  chipText: { ...font('bold', 13) },
});
