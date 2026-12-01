/** The Likes screen header: its title and the "Likes you" / "Likes sent" switch. */
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { font, radius } from '../../../../shared/theme/theme';
import { useTheme } from '../../../../shared/hooks/useTheme';

export type TabType = 'incoming' | 'sent';

export function LikesHeader({
  likesCount,
  activeTab,
  onSelectTab,
}: {
  likesCount: number;
  activeTab: TabType;
  onSelectTab: (tab: TabType) => void;
}) {
  const { colors, isDark } = useTheme();

  const tabs: { id: TabType; label: string }[] = [
    { id: 'incoming', label: likesCount > 0 ? `Likes you · ${likesCount}` : 'Likes you' },
    { id: 'sent', label: 'Likes sent' },
  ];

  return (
    <View style={styles.header}>
      <Text style={[styles.title, { color: colors.text }]} accessibilityRole="header">Likes</Text>
      <View
        accessibilityRole="tablist"
        style={[
          styles.segment,
          // A white pill on a white track would vanish in light mode.
          { backgroundColor: isDark ? colors.surface : colors.surface2, borderColor: colors.border },
        ]}
      >
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <TouchableOpacity
              key={tab.id}
              style={[styles.segmentTab, active && styles.segmentTabActive]}
              onPress={() => onSelectTab(tab.id)}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              accessibilityLabel={tab.label}
            >
              <Text
                style={active ? styles.segmentTextActive : [styles.segmentText, { color: colors.textSecondary }]}
                numberOfLines={1}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingTop: 20,
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 14,
  },
  title: {
    ...font('extrabold', 28, 34),
    letterSpacing: -0.5,
  },
  segment: {
    flexDirection: 'row',
    padding: 4,
    borderWidth: 1,
    borderRadius: radius.pill,
  },
  segmentTab: {
    flex: 1,
    minHeight: 36,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  segmentTabActive: {
    backgroundColor: '#FFFFFF',
  },
  segmentText: {
    ...font('semibold', 14),
  },
  segmentTextActive: {
    ...font('extrabold', 14),
    color: '#17181C',
  },
});
