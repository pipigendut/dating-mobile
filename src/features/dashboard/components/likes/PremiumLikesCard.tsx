/** The card over the "Likes you" grid that offers Premium to see who likes you. */
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Crown } from 'lucide-react-native';
import { font, radius } from '../../../../shared/theme/theme';
import { useTheme } from '../../../../shared/hooks/useTheme';

export function PremiumLikesCard({ onUpgrade }: { onUpgrade: () => void }) {
  const { colors, isDark } = useTheme();
  return (
    <TouchableOpacity
      activeOpacity={0.9}
      onPress={onUpgrade}
      style={[styles.premiumCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
      accessibilityRole="button"
      accessibilityLabel="See who likes you. Upgrade to Premium"
    >
      {isDark && (
        <LinearGradient
          colors={['#2A1416', colors.surface]}
          locations={[0, 0.7]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        />
      )}
      <View style={[styles.crownTile, { backgroundColor: colors.amberSoft }]}>
        <Crown size={22} color={colors.amber} fill={colors.amber} />
      </View>
      <View style={styles.premiumText}>
        <Text style={[styles.premiumTitle, { color: colors.text }]}>See who likes you</Text>
        <Text style={[styles.premiumSubtitle, { color: colors.textSecondary }]}>
          Match with them in one tap, with Premium.
        </Text>
      </View>
      <View style={[styles.upgradePill, { backgroundColor: colors.primary }]}>
        <Text style={styles.upgradeText}>Upgrade</Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  premiumCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 14,
    paddingLeft: 16,
    paddingRight: 14,
    borderRadius: radius.section,
    borderWidth: 1,
    overflow: 'hidden',
  },
  crownTile: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  premiumText: {
    flex: 1,
    gap: 2,
  },
  premiumTitle: {
    ...font('extrabold', 15, 20),
  },
  premiumSubtitle: {
    ...font('regular', 13, 18),
  },
  upgradePill: {
    height: 40,
    paddingHorizontal: 16,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  upgradeText: {
    ...font('extrabold', 14),
    color: '#FFFFFF',
  },
});
