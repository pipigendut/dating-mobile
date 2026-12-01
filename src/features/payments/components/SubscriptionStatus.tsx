import React from 'react';
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { RefreshCw, Hourglass } from 'lucide-react-native';

import { useTheme } from '../../../shared/hooks/useTheme';
import { Colors, font, radius } from '../../../shared/theme/theme';
import { SubscriptionInfo } from '../../../shared/types/monetization';
import { SubscriptionTone, subscriptionLine } from '../subscription';

export function toneColors(tone: SubscriptionTone, colors: Colors) {
  switch (tone) {
    case 'renews':
      return { bg: colors.successSoft, fg: colors.success };
    case 'soon':
      return { bg: colors.amberSoft, fg: colors.amber };
    case 'active':
      return { bg: colors.surface2, fg: colors.textSecondary };
  }
}

/** Where a subscription stands, as a pill: "Renews 30 Dec 2026", "Active until …", "Ends in 2 days · 3 Dec". */
export function SubscriptionStatusPill({ sub, style }: { sub: SubscriptionInfo; style?: StyleProp<ViewStyle> }) {
  const { colors } = useTheme();
  const { tone, text } = subscriptionLine(sub);
  const { bg, fg } = toneColors(tone, colors);
  const Icon = tone === 'renews' ? RefreshCw : tone === 'soon' ? Hourglass : null;
  return (
    <View style={[styles.pill, { backgroundColor: bg }, style]} accessibilityLabel={text}>
      {Icon && <Icon size={13} color={fg} strokeWidth={2.6} />}
      <Text style={[styles.pillText, { color: fg }]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 6, height: 28, paddingHorizontal: 11, borderRadius: radius.pill },
  pillText: { ...font('extrabold', 12) },
});
