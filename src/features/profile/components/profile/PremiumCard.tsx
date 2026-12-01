/** The Swipee Premium card on the profile tab: current plan, status, the benefits table and plan buttons. */
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Crown } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { UserData } from '../../../../shared/types/user';
import { useSubscriptionStatus } from '../../../../services/api/monetization';
import { SubscriptionStatusPill } from '../../../payments/components/SubscriptionStatus';
import { useTheme } from '../../../../shared/hooks/useTheme';
import { styles as screenStyles } from '../../screens/ProfileScreen.styles';
import { BenefitsTable } from './BenefitsTable';
import { styles } from './PremiumCard.styles';

interface PremiumCardProps {
  userData: UserData;
  onShowPlans: () => void;
}

export function PremiumCard({ userData, onShowPlans }: PremiumCardProps) {
  const navigation = useNavigation<any>();
  const { colors, isDark } = useTheme();
  const { data: status } = useSubscriptionStatus();
  const running = status?.subscription;
  const planLabel = userData.subscription?.isActive && userData.subscription.planName
    ? userData.subscription.planName.toUpperCase()
    : 'FREE';
  const canUpgrade = !userData.subscription?.isActive || userData.subscription?.planName?.toLowerCase() !== 'ultimate';

  const amberTile = colors.amberSoft;

  return (
    <View style={[screenStyles.card, styles.premiumCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      {isDark && (
        <LinearGradient
          colors={['#3A2A0C', colors.surface]}
          locations={[0, 0.7]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        />
      )}
      <View style={styles.premiumHeader}>
        <View style={[screenStyles.iconTile, { backgroundColor: amberTile }]}>
          <Crown size={20} color={colors.amber} fill={colors.amber} />
        </View>
        <View style={screenStyles.rowBody}>
          <View style={styles.premiumTitleRow}>
            <Text style={[screenStyles.rowTitle, styles.premiumTitle, { color: colors.text }]}>Swipee Premium</Text>
            <View style={[styles.planBadge, { backgroundColor: userData.subscription?.isActive ? colors.primarySoft : colors.surface2 }]}>
              <Text style={[styles.planBadgeText, { color: userData.subscription?.isActive ? colors.primaryText : colors.textSecondary }]}>
                {planLabel}
              </Text>
            </View>
          </View>
          {running ? (
            <TouchableOpacity
              onPress={() => navigation.navigate('Subscription')}
              accessibilityRole="button"
              accessibilityHint="Opens your subscription"
              style={styles.statusTap}
            >
              <SubscriptionStatusPill sub={running} />
            </TouchableOpacity>
          ) : (
            <Text style={[screenStyles.rowSubtitle, { color: colors.textSecondary }]}>
              Unlimited likes, rewind a pass, see who likes you.
            </Text>
          )}
        </View>
        {canUpgrade && (
          <TouchableOpacity
            style={[styles.plansButton, { backgroundColor: colors.text }]}
            onPress={onShowPlans}
            accessibilityRole="button"
            accessibilityLabel="See plans"
            hitSlop={{ top: 4, bottom: 4 }}
          >
            <Text style={[styles.plansButtonText, { color: colors.background }]}>See plans</Text>
          </TouchableOpacity>
        )}
      </View>

      <BenefitsTable />

      <TouchableOpacity
        style={[styles.seeAllBtn, { backgroundColor: colors.surface2, borderColor: colors.border }]}
        onPress={onShowPlans}
        accessibilityRole="button"
        accessibilityLabel="See all benefits"
      >
        <Text style={[styles.seeAllText, { color: colors.text }]}>See all benefits</Text>
      </TouchableOpacity>
    </View>
  );
}
