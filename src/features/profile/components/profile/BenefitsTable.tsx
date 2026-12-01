/** What each paid plan includes, as a Plus / Premium / Ultimate table built from the plans' features. */
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Check, Lock } from 'lucide-react-native';
import { usePlans } from '../../../../services/api/monetization';
import { useTheme } from '../../../../shared/hooks/useTheme';
import { font } from '../../../../shared/theme/theme';

export function BenefitsTable() {
  const { colors } = useTheme();
  const { data: plans } = usePlans();

  const getFeatureValue = (planName: string, featureKey: string) => {
    const plan = plans?.find(p => p.name.toLowerCase() === planName.toLowerCase());
    if (!plan) return false;
    const feature = plan.features?.find(f => f.feature_key === featureKey);
    if (!feature) return false;

    if (feature.is_consumable && feature.amount > 0) {
      return `${feature.amount}/mo`;
    }
    return true;
  };

  const benefits = [
    { label: 'Unlimited Likes', key: 'unlimited_likes' },
    { label: 'See Who Likes', key: 'see_likes' },
    { label: 'Free Boost', key: 'monthly_boost' },
    { label: 'Free Crush', key: 'monthly_crush' },
    { label: 'Rewind', key: 'rewind' },
    { label: 'Send Photos', key: 'send_photos' },
    { label: 'Hide Ads', key: 'hide_ads' },
  ].map(item => ({
    label: item.label,
    plus: getFeatureValue('Plus', item.key),
    premium: getFeatureValue('Premium', item.key),
    ultimate: getFeatureValue('Ultimate', item.key),
  }));

  const renderBenefit = (value: string | boolean) =>
    typeof value === 'boolean' ? (
      value ? <Check size={14} color={colors.text} /> : <Lock size={14} color={colors.textSecondary} />
    ) : (
      <Text style={[styles.rowText, { color: colors.text }]}>{value}</Text>
    );

  return (
    <View style={styles.table}>
      <View style={styles.tableHeader}>
        <Text style={[styles.tableColTitle, { color: colors.textSecondary }]}>What’s included</Text>
        <Text style={[styles.tablePlanTitle, { color: colors.text }]}>Plus</Text>
        <Text style={[styles.tablePlanTitle, { color: colors.text }]}>Premium</Text>
        <Text style={[styles.tablePlanTitle, { color: colors.text }]}>Ultimate</Text>
      </View>

      {benefits.map((item, idx) => (
        <View key={idx} style={[styles.tableRow, { borderTopColor: colors.border }]}>
          <Text style={[styles.rowLabel, { color: colors.text }]}>{item.label}</Text>
          <View style={styles.rowItem}>{renderBenefit(item.plus)}</View>
          <View style={styles.rowItem}>{renderBenefit(item.premium)}</View>
          <View style={styles.rowItem}>{renderBenefit(item.ultimate)}</View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  table: {
    marginTop: 18,
  },
  tableHeader: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  tableColTitle: {
    ...font('medium', 12),
    flex: 2,
  },
  tablePlanTitle: {
    ...font('bold', 11),
    flex: 1,
    textAlign: 'center',
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 11,
    borderTopWidth: 1,
    alignItems: 'center',
  },
  rowLabel: {
    ...font('medium', 13),
    flex: 2,
  },
  rowItem: {
    flex: 1,
    alignItems: 'center',
  },
  rowText: {
    ...font('bold', 10),
  },
});
