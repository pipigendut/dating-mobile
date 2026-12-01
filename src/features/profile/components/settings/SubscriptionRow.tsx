/** The Subscription row of the Settings account section. */
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { ChevronRight, Crown } from 'lucide-react-native';
import { useTheme } from '../../../../shared/hooks/useTheme';
import { useSubscriptionStatus } from '../../../../services/api/monetization';
import { subscriptionLine } from '../../../payments/subscription';
import { styles as screenStyles } from '../../screens/SettingsScreen.styles';

/** The plan the user has and until when, opening Settings → Subscription. */
export function SubscriptionRow({ onPress }: { onPress: () => void }) {
  const { colors } = useTheme();
  const { data: status } = useSubscriptionStatus();
  const sub = status?.subscription;
  const value = sub ? `${sub.plan_name} · ${subscriptionLine(sub).text.replace(/^\S+/, (w) => w.toLowerCase())}` : 'Free';
  return (
    <TouchableOpacity
      style={[screenStyles.item, { borderBottomColor: colors.border }]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Subscription, ${value}`}
    >
      <View style={screenStyles.itemLeft}>
        <Crown size={20} color={sub ? colors.amber : colors.textSecondary} />
        <Text style={[screenStyles.itemLabel, { color: colors.text }]}>Subscription</Text>
      </View>
      <View style={[screenStyles.itemRight, styles.subscriptionValue]}>
        <Text style={[screenStyles.itemValue, { color: colors.textSecondary }]} numberOfLines={1}>{value}</Text>
        <ChevronRight size={18} color={colors.textSecondary} />
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  subscriptionValue: { flexShrink: 1, marginLeft: 12 },
});
