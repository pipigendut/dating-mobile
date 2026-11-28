import React from 'react';
import { Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Check } from 'lucide-react-native';
import { useTheme } from '../../../shared/hooks/useTheme';
import { font, radius } from '../../../shared/theme/theme';

interface SelectChipProps {
  emoji: string;
  label: string;
  selected: boolean;
  onPress: () => void;
  disabled?: boolean;
}

/** A pick-many pill: emoji and label, red border and check when picked. */
export default function SelectChip({ emoji, label, selected, onPress, disabled = false }: SelectChipProps) {
  const { colors } = useTheme();

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.8}
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityState={{ checked: selected, disabled }}
      style={[
        styles.chip,
        selected
          ? { backgroundColor: colors.primarySoft, borderColor: colors.primary }
          : { backgroundColor: colors.surface, borderColor: colors.border },
        disabled && styles.disabled,
      ]}
    >
      <Text style={styles.emoji} accessibilityElementsHidden importantForAccessibility="no">{emoji}</Text>
      <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
      {selected && <Check size={14} color={colors.primaryText} strokeWidth={3.2} />}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 44,
    paddingHorizontal: 16,
    borderRadius: radius.pill,
    borderWidth: 1.5,
  },
  disabled: {
    opacity: 0.45,
  },
  emoji: {
    ...font('regular', 16),
  },
  label: {
    ...font('bold', 14),
  },
});
