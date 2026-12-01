/** The full-screen "Code redeemed" view listing what the code gave. */
import React from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Crown, Gift, Star, X, Zap } from 'lucide-react-native';
import { Button } from '../../../../shared/components/ui/Button';
import { Colors } from '../../../../shared/theme/theme';
import { RedeemCodeResponse, RewardLine, rewardLines } from '../../../../services/api/promotion';
import { styles as modalStyles } from '../RedeemCodeModal.styles';
import { styles } from './RedeemSuccess.styles';

interface RedeemSuccessProps {
  result: RedeemCodeResponse;
  colors: Colors;
  insets: { top: number; bottom: number };
  onDone: () => void;
}

export function RedeemSuccess({ result, colors, insets, onDone }: RedeemSuccessProps) {
  const lines = rewardLines(result.rewards);

  return (
    <View style={[styles.success, { backgroundColor: colors.background }]}>
      <LinearGradient
        colors={[colors.primarySoft, colors.background]}
        style={styles.successGlow}
        pointerEvents="none"
      />
      <TouchableOpacity
        style={[styles.successClose, { top: insets.top + 12, backgroundColor: colors.surface2, borderColor: colors.border }]}
        onPress={onDone}
        accessibilityRole="button"
        accessibilityLabel="Close"
      >
        <X size={20} color={colors.text} strokeWidth={2.6} />
      </TouchableOpacity>

      <ScrollView
        contentContainerStyle={[styles.successContent, { paddingTop: insets.top + 88, paddingBottom: Math.max(insets.bottom, 20) + 16 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.giftBadge, { backgroundColor: colors.primary, borderColor: colors.white, shadowColor: colors.primary }]}>
          <Gift size={42} color={colors.white} />
        </View>
        <Text style={[styles.eyebrow, { color: colors.primaryText }]}>Code redeemed</Text>
        <Text style={[styles.promotion, { color: colors.text }]} accessibilityRole="header">{result.promotion}</Text>
        {!!result.description && (
          <Text style={[styles.description, { color: colors.textSecondary }]}>{result.description}</Text>
        )}

        <View style={[styles.rewards, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[modalStyles.label, styles.rewardsLabel, { color: colors.textSecondary }]} accessibilityRole="header">You got</Text>
          {lines.map((line, i) => (
            <View
              key={i}
              style={[styles.reward, i > 0 && { borderTopWidth: 1, borderTopColor: colors.border }]}
              accessible
              accessibilityLabel={line.detail ? `${line.title}, ${line.detail}` : line.title}
            >
              <RewardIcon icon={line.icon} colors={colors} />
              <Text style={[styles.rewardTitle, { color: colors.text }]}>{line.title}</Text>
              {line.detail && <Text style={[styles.rewardDetail, { color: colors.textSecondary }]}>{line.detail}</Text>}
            </View>
          ))}
        </View>

        <View style={styles.push} />
        <Button title="Done" onPress={onDone} style={modalStyles.bigButton} textStyle={modalStyles.bigButtonText} />
      </ScrollView>
    </View>
  );
}

function RewardIcon({ icon, colors }: { icon: RewardLine['icon']; colors: Colors }) {
  if (icon === 'crush') {
    return (
      <View style={[styles.rewardIcon, { backgroundColor: colors.crushSoft }]}>
        <Star size={18} color={colors.crushText} fill={colors.crushText} />
      </View>
    );
  }
  return (
    <View style={[styles.rewardIcon, { backgroundColor: colors.amberSoft }]}>
      {icon === 'plan'
        ? <Crown size={20} color={colors.amber} fill={colors.amber} />
        : <Zap size={20} color={colors.amber} fill={colors.amber} />}
    </View>
  );
}
