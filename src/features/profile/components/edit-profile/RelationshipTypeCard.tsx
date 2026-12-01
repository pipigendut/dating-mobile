/** Edit Profile "Looking for" card: one relationship type picked from a radio list. */
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Check } from 'lucide-react-native';

import { MasterItem } from '../../../../shared/types/user';
import { useTheme } from '../../../../shared/hooks/useTheme';
import { font, radius } from '../../../../shared/theme/theme';
import { styles as screenStyles } from '../../screens/EditProfileScreen.styles';

interface RelationshipTypeCardProps {
  options: MasterItem[];
  relationshipType: string[];
  onToggle: (id: string) => void;
}

export function RelationshipTypeCard({ options, relationshipType, onToggle }: RelationshipTypeCardProps) {
  const { colors } = useTheme();

  return (
    <View style={[screenStyles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <Text style={[screenStyles.label, { color: colors.textSecondary }]}>Looking for</Text>
      <View style={styles.selectionList} accessibilityRole="radiogroup">
        {options.map((option: MasterItem) => {
          const selected = relationshipType.includes(option.id);
          return (
            <TouchableOpacity
              key={option.id}
              onPress={() => onToggle(option.id)}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              style={[
                styles.selectionRow,
                { backgroundColor: colors.surface2, borderColor: colors.border },
                selected && { borderColor: colors.primary, backgroundColor: colors.primarySoft, borderWidth: 1.5 },
              ]}
            >
              {!!option.icon && <Text style={styles.rowEmoji}>{option.icon}</Text>}
              <Text style={[styles.rowText, { color: colors.text }, selected && styles.selectedText]}>
                {option.name}
              </Text>
              {selected && (
                <View style={[styles.checkDot, { backgroundColor: colors.primary }]}>
                  <Check size={13} color={colors.white} strokeWidth={3.4} />
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  selectionList: {
    gap: 8,
  },
  selectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    height: 50,
    paddingHorizontal: 14,
    borderRadius: radius.control,
    borderWidth: 1,
  },
  rowEmoji: {
    fontSize: 20,
  },
  rowText: {
    ...font('semibold', 15),
    flex: 1,
  },
  selectedText: {
    ...font('extrabold', 15),
  },
  checkDot: {
    width: 22,
    height: 22,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
