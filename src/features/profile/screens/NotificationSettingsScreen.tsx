import React, { useCallback } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { Bell, BellOff, ChevronLeft, Flame, Heart, Info, MessageCircle, Sparkles, type LucideIcon } from 'lucide-react-native';

import { ScreenLayout } from '../../../shared/components/layout/ScreenLayout';
import { useTheme } from '../../../shared/hooks/useTheme';
import { font, radius } from '../../../shared/theme/theme';
import { useNotificationStore, type NotificationSetting } from '../../../store/useNotificationStore';
import { useToastStore } from '../../../store/useToastStore';
import { FCMService } from '../../../services/notifications/FCMService';
import { deviceApi } from '../../../services/api/device';
import { enablePush, explainPush } from '../../../services/notifications/enablePush';

const SETTING_ICONS: Record<string, LucideIcon> = {
  new_message: MessageCircle,
  new_match: Flame,
  new_like: Heart,
  new_crush: Sparkles,
};

/** Push on this device, and which kinds of notifications the user wants. Opened from Settings. */
export default function NotificationSettingsScreen() {
  const navigation = useNavigation();
  const { colors } = useTheme();
  const { pushEnabled, setPushEnabled, settings, setSetting, initialize, isLoading } = useNotificationStore();

  // Each visit reads the kinds from the server and push from the device: it
  // may have been allowed or blocked in the system's settings meanwhile.
  useFocusEffect(
    useCallback(() => {
      void initialize();
      FCMService.permissionStatus()
        .then((status) => setPushEnabled(status === 'granted'))
        .catch((err) => console.error('[NotificationSettings] Failed to check permission:', err));
    }, [initialize, setPushEnabled])
  );

  const toggleDevice = async (on: boolean) => {
    if (on) {
      // The same steps and messages as the home screen's prompt.
      explainPush(await enablePush());
      return;
    }
    const { showToast } = useToastStore.getState();
    try {
      // Only this device stops; the kinds chosen below stay for when it's back on.
      await deviceApi.clearPushToken();
      setPushEnabled(false);
      showToast('Push notifications turned off on this device', 'success');
    } catch (err) {
      console.error('[NotificationSettings] Failed to turn push off:', err);
      showToast('Couldn’t turn notifications off. Try again.', 'error');
    }
  };

  const renderKind = (setting: NotificationSetting, last: boolean) => {
    const Icon = SETTING_ICONS[setting.type] || Bell;
    const off = !pushEnabled;
    return (
      <View
        key={setting.id}
        style={[styles.kind, { borderBottomColor: colors.border }, last && styles.lastKind]}
      >
        <View style={[styles.kindIcon, { backgroundColor: colors.surface2 }]}>
          <Icon size={20} color={off ? colors.textSecondary : colors.primaryText} />
        </View>
        <View style={styles.kindText}>
          <Text style={[styles.kindTitle, { color: off ? colors.textSecondary : colors.text }]}>{setting.title}</Text>
          <Text style={[styles.kindDescription, { color: colors.textSecondary }]}>{setting.description}</Text>
        </View>
        <Switch
          value={setting.is_user_enable}
          onValueChange={(value) => setSetting(setting.id, value)}
          disabled={off}
          trackColor={{ false: colors.border, true: colors.primarySoft }}
          thumbColor={setting.is_user_enable ? colors.primary : colors.textSecondary}
          accessibilityLabel={setting.title}
        />
      </View>
    );
  };

  return (
    <ScreenLayout>
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={[styles.roundButton, { backgroundColor: colors.surface }]}
          accessibilityRole="button"
          accessibilityLabel="Back to settings"
        >
          <ChevronLeft size={24} color={colors.text} strokeWidth={2.6} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: colors.text }]} accessibilityRole="header">
          Notifications
        </Text>
        <View style={styles.roundButton} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        <View style={[styles.card, styles.device, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={[styles.deviceIcon, { backgroundColor: pushEnabled ? colors.primarySoft : colors.surface2 }]}>
            {pushEnabled ? <Bell size={24} color={colors.primaryText} /> : <BellOff size={24} color={colors.textSecondary} />}
          </View>
          <View style={styles.kindText}>
            <Text style={[styles.deviceTitle, { color: colors.text }]}>Push Notifications</Text>
            <Text style={[styles.kindDescription, { color: colors.textSecondary }]}>
              {pushEnabled ? 'On for this device' : 'Off for this device'}
            </Text>
          </View>
          <Switch
            value={pushEnabled}
            onValueChange={toggleDevice}
            trackColor={{ false: colors.border, true: colors.primarySoft }}
            thumbColor={pushEnabled ? colors.primary : colors.textSecondary}
            accessibilityLabel="Push notifications on this device"
          />
        </View>

        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>NOTIFY ME ABOUT</Text>
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          {isLoading ? (
            <ActivityIndicator style={styles.loading} color={colors.primary} />
          ) : (
            settings.map((setting, i) => renderKind(setting, i === settings.length - 1))
          )}
        </View>

        <View style={styles.info}>
          <Info size={16} color={colors.textSecondary} />
          <Text style={[styles.infoText, { color: colors.textSecondary }]}>
            Choose exactly which activities you want to be notified about.
          </Text>
        </View>
      </ScrollView>
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingTop: 14,
    paddingBottom: 12,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
  },
  roundButton: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    ...font('extrabold', 17),
    flex: 1,
    textAlign: 'center',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  card: {
    borderRadius: radius.section,
    borderWidth: 1,
    overflow: 'hidden',
  },
  device: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    marginBottom: 24,
  },
  deviceIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deviceTitle: {
    ...font('bold', 16),
    marginBottom: 2,
  },
  sectionTitle: {
    ...font('bold', 12),
    letterSpacing: 1,
    marginBottom: 10,
    marginLeft: 4,
  },
  kind: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderBottomWidth: 1,
  },
  lastKind: {
    borderBottomWidth: 0,
  },
  kindIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kindText: {
    flex: 1,
  },
  kindTitle: {
    ...font('semibold', 15),
    marginBottom: 2,
  },
  kindDescription: {
    ...font('regular', 12, 17),
  },
  loading: {
    padding: 40,
  },
  info: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 16,
    paddingHorizontal: 4,
  },
  infoText: {
    ...font('regular', 12, 18),
    flex: 1,
  },
});
