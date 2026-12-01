/** Profile tab list: verification, the double-date group and promo codes. */
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { ShieldCheck, ChevronRight, Check, Users, Ticket } from 'lucide-react-native';
import { useTheme } from '../../../../shared/hooks/useTheme';
import { styles as screenStyles } from '../../screens/ProfileScreen.styles';

interface ProfileActionsListProps {
  isVerified: boolean;
  onVerify: () => void;
  onRedeem: () => void;
}

export function ProfileActionsList({ isVerified, onVerify, onRedeem }: ProfileActionsListProps) {
  const navigation = useNavigation<any>();
  const { colors } = useTheme();

  const blueTile = colors.crushSoft;
  const blueIcon = colors.crushText;

  return (
    <View style={[screenStyles.card, styles.list, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <TouchableOpacity
        style={styles.item}
        onPress={onVerify}
        disabled={isVerified}
        accessibilityRole="button"
        accessibilityLabel={isVerified ? 'Profile verified' : 'Verify your profile'}
        accessibilityState={{ disabled: isVerified }}
      >
        <View style={[screenStyles.iconTile, { backgroundColor: blueTile }]}>
          <ShieldCheck size={20} color={blueIcon} />
        </View>
        <View style={screenStyles.rowBody}>
          <Text style={[screenStyles.rowTitle, { color: colors.text }]}>
            {isVerified ? 'Profile verified' : 'Verify your profile'}
          </Text>
          <Text style={[screenStyles.rowSubtitle, { color: colors.textSecondary }]}>
            {isVerified ? 'Your identity is confirmed' : 'Get the blue badge with a selfie'}
          </Text>
        </View>
        {isVerified
          ? <Check size={18} color={colors.success} />
          : <ChevronRight size={18} color={colors.textSecondary} />}
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.item}
        onPress={() => navigation.navigate('GroupManagement')}
        accessibilityRole="button"
        accessibilityLabel="Double-date group"
      >
        <View style={[screenStyles.iconTile, { backgroundColor: colors.primarySoft }]}>
          <Users size={20} color={colors.primaryText} />
        </View>
        <View style={screenStyles.rowBody}>
          <Text style={[screenStyles.rowTitle, { color: colors.text }]}>Double-date group</Text>
          <Text style={[screenStyles.rowSubtitle, { color: colors.textSecondary }]}>Swipe together with a friend</Text>
        </View>
        <ChevronRight size={18} color={colors.textSecondary} />
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.item}
        onPress={onRedeem}
        accessibilityRole="button"
        accessibilityLabel="Redeem a code"
        accessibilityHint="Got a promo code? Use it here"
      >
        <View style={[screenStyles.iconTile, { backgroundColor: colors.successSoft }]}>
          <Ticket size={20} color={colors.success} />
        </View>
        <View style={screenStyles.rowBody}>
          <Text style={[screenStyles.rowTitle, { color: colors.text }]}>Redeem a code</Text>
          <Text style={[screenStyles.rowSubtitle, { color: colors.textSecondary }]}>Got a promo code? Use it here</Text>
        </View>
        <ChevronRight size={18} color={colors.textSecondary} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    padding: 6,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 10,
    borderRadius: 14,
    minHeight: 60,
  },
});
