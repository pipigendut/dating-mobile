/** The "ACCOUNT SETTINGS" section of Settings: email, notifications, visibility, plan, history, data and safety rows. */
import React from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator } from 'react-native';
import { ChevronRight, Bell, Shield, Ban, Flag, Receipt, Download } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../../../../shared/hooks/useTheme';
import { ActiveStatusRow } from '../ActiveStatusRow';
import { ShowInSwipeRow } from '../ShowInSwipeRow';
import { SubscriptionRow } from './SubscriptionRow';
import { styles } from '../../screens/SettingsScreen.styles';

interface AccountSettingsSectionProps {
  email: string | undefined;
  pushEnabled: boolean;
  isExporting: boolean;
  onDownloadData: () => void;
  onOpenBlocked: () => void;
  onOpenRecentChats: () => void;
}

export function AccountSettingsSection({
  email,
  pushEnabled,
  isExporting,
  onDownloadData,
  onOpenBlocked,
  onOpenRecentChats,
}: AccountSettingsSectionProps) {
  const { colors } = useTheme();
  const navigation = useNavigation<any>();

  return (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>ACCOUNT SETTINGS</Text>
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={[styles.item, { borderBottomColor: colors.border }]}>
          <View style={styles.itemLeft}>
            <Shield size={20} color={colors.textSecondary} />
            <Text style={[styles.itemLabel, { color: colors.text }]}>Email</Text>
          </View>
          <Text style={[styles.itemValue, styles.email, { color: colors.textSecondary }]} numberOfLines={1}>{email}</Text>
        </View>

        <TouchableOpacity
          style={[styles.item, { borderBottomColor: colors.border }]}
          onPress={() => navigation.navigate('NotificationSettings')}
        >
          <View style={styles.itemLeft}>
            <Bell size={20} color={pushEnabled ? colors.primaryText : colors.textSecondary} />
            <View>
              <Text style={[styles.itemLabel, { color: colors.text }]}>Push Notifications</Text>
            </View>
          </View>
          <ChevronRight size={18} color={colors.textSecondary} />
        </TouchableOpacity>

        <ShowInSwipeRow />
        <ActiveStatusRow />

        <SubscriptionRow onPress={() => navigation.navigate('Subscription')} />

        <TouchableOpacity
          style={[styles.item, { borderBottomColor: colors.border }]}
          onPress={() => navigation.navigate('PurchaseHistory')}
        >
          <View style={styles.itemLeft}>
            <Receipt size={20} color={colors.textSecondary} />
            <Text style={[styles.itemLabel, { color: colors.text }]}>Purchase history</Text>
          </View>
          <ChevronRight size={18} color={colors.textSecondary} />
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.item, { borderBottomColor: colors.border }]}
          onPress={onDownloadData}
          disabled={isExporting}
          accessibilityRole="button"
          accessibilityState={{ busy: isExporting, disabled: isExporting }}
          accessibilityHint="Saves everything Swipee holds about you in one file"
        >
          <View style={styles.itemLeft}>
            <Download size={20} color={colors.textSecondary} />
            <Text style={[styles.itemLabel, { color: colors.text }]}>Download my data</Text>
          </View>
          {isExporting ? (
            <View style={styles.itemRight}>
              <ActivityIndicator size="small" color={colors.textSecondary} />
              <Text style={[styles.itemValue, { color: colors.textSecondary }]}>Preparing…</Text>
            </View>
          ) : (
            <ChevronRight size={18} color={colors.textSecondary} />
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.item, { borderBottomColor: colors.border }]}
          onPress={onOpenBlocked}
        >
          <View style={styles.itemLeft}>
            <Ban size={20} color={colors.textSecondary} />
            <Text style={[styles.itemLabel, { color: colors.text }]}>Blocked</Text>
          </View>
          <ChevronRight size={18} color={colors.textSecondary} />
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.item, styles.lastItem]}
          onPress={onOpenRecentChats}
        >
          <View style={styles.itemLeft}>
            <Flag size={20} color={colors.textSecondary} />
            <Text style={[styles.itemLabel, { color: colors.text }]}>Report a past chat</Text>
          </View>
          <ChevronRight size={18} color={colors.textSecondary} />
        </TouchableOpacity>
      </View>
    </View>
  );
}
