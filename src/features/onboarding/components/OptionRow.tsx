import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Check } from 'lucide-react-native';
import { useTheme } from '../../../shared/hooks/useTheme';
import { font } from '../../../shared/theme/theme';

interface OptionRowProps {
  emoji: string;
  label: string;
  selected: boolean;
  onPress: () => void;
  /** radio for pick-one lists, checkbox for pick-many. */
  role: 'radio' | 'checkbox';
}

/** A full-width onboarding choice: emoji, label, and a red check when picked. */
export default function OptionRow({ emoji, label, selected, onPress, role }: OptionRowProps) {
  const { colors } = useTheme();

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.8}
      accessibilityRole={role}
      accessibilityLabel={label}
      accessibilityState={{ checked: selected }}
      style={[
        styles.option,
        selected
          ? { backgroundColor: colors.primarySoft, borderColor: colors.primary }
          : { backgroundColor: colors.surface, borderColor: colors.border },
      ]}
    >
      <Text style={styles.emoji} accessibilityElementsHidden importantForAccessibility="no">{emoji}</Text>
      <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
      {selected && (
        <View style={[styles.checkCircle, { backgroundColor: colors.primary }]}>
          <Check size={15} color={colors.white} strokeWidth={3.2} />
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    height: 62,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1.5,
  },
  emoji: {
    ...font('regular', 24),
    width: 30,
    textAlign: 'center',
  },
  label: {
    ...font('bold', 16),
    flex: 1,
  },
  checkCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
