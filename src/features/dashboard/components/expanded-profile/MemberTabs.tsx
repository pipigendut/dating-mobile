/** A tab per group member in ExpandedProfileModal, to show one member's details at a time. */
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import type { PublicProfile } from '../../../../shared/types/entity';
import { useTheme } from '../../../../shared/hooks/useTheme';
import { font, radius } from '../../../../shared/theme/theme';

export function MemberTabs({
  members,
  member,
  onSelect,
}: {
  members: PublicProfile[];
  member: number;
  onSelect: (index: number) => void;
}) {
  const { colors } = useTheme();
  return (
    <View style={[styles.tabs, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      {members.slice(0, 4).map((m, i) => {
        const active = i === member;
        return (
          <TouchableOpacity
            key={m.id ?? i}
            style={[styles.tab, active && { backgroundColor: colors.surface2 }]}
            onPress={() => onSelect(i)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
          >
            <Text
              style={[styles.tabText, { color: active ? colors.text : colors.textSecondary }]}
              numberOfLines={1}
            >
              {m.full_name?.split(' ')[0] ?? `Member ${i + 1}`}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  tabs: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: radius.control,
    borderWidth: 1,
  },
  tab: {
    flex: 1,
    minHeight: 44,
    justifyContent: 'center',
    borderRadius: 12,
    alignItems: 'center',
  },
  tabText: {
    ...font('bold', 14),
  },
});
