/** A selectable master-data chip (gender, language, interest) on Edit Profile. */
import React from 'react';
import { Text, TouchableOpacity, StyleSheet } from 'react-native';

import { MasterItem } from '../../../../shared/types/user';
import { Colors, font, radius } from '../../../../shared/theme/theme';

export function Chip({ option, selected, onPress, colors }: {
  option: MasterItem;
  selected: boolean;
  onPress: () => void;
  colors: Colors;
}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      hitSlop={{ top: 3, bottom: 3 }}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={[
        styles.chip,
        { backgroundColor: colors.surface2, borderColor: colors.border },
        selected && { borderColor: colors.primary, backgroundColor: colors.primarySoft, borderWidth: 1.5 },
      ]}
    >
      {!!option.icon && <Text style={styles.chipEmoji}>{option.icon}</Text>}
      <Text style={[styles.chipText, { color: selected ? colors.primaryText : colors.text }, selected && styles.selectedChipText]}>
        {option.name}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  chip: {
    height: 38,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  chipEmoji: {
    fontSize: 14,
  },
  chipText: {
    ...font('semibold', 14),
  },
  selectedChipText: {
    ...font('extrabold', 14),
  },
});
