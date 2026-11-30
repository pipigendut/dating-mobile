import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Bell, X } from 'lucide-react-native';

import { storage } from '../../../lib/storage';
import { FCMService } from '../../../services/notifications/FCMService';
import { enablePush, explainPush } from '../../../services/notifications/enablePush';
import { useTheme } from '../../../shared/hooks/useTheme';
import { font, glass, radius } from '../../../shared/theme/theme';
import { useNotificationStore } from '../../../store/useNotificationStore';
import { useToastStore } from '../../../store/useToastStore';
import { dismissedNow, parsePushPromptState, promptDue } from '../pushPromptSchedule';

/** When the prompt was last closed, and how often; Settings still turns push on. */
const STATE_KEY = 'push_prompt';

/**
 * A small card under Discover's tabs asking to turn notifications on. It
 * shows while they are off: closed, it comes back later each time (see
 * pushPromptSchedule), and Allow turns on push and every kind of
 * notification.
 */
export function PushPrompt({ onPhoto }: { onPhoto: boolean }) {
  const { colors } = useTheme();
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const [saved, status] = await Promise.all([storage.getItem(STATE_KEY), FCMService.permissionStatus()]);
        if (live) setVisible(status !== 'granted' && promptDue(parsePushPromptState(saved), Date.now()));
      } catch (err) {
        console.warn('[PushPrompt] checking push failed', err);
      }
    })();
    return () => {
      live = false;
    };
  }, []);

  if (!visible) return null;

  const allow = async () => {
    setBusy(true);
    const result = await enablePush();
    // Allowing here means every kind: likes, matches, messages and crushes.
    if (result === 'enabled') await useNotificationStore.getState().enableAllKinds();
    setBusy(false);
    explainPush(result);
    if (result === 'enabled') setVisible(false);
  };

  const dismiss = async () => {
    setVisible(false);
    useToastStore.getState().showToast('We’ll remind you later. You can turn notifications on anytime in Settings.', 'info');
    try {
      const saved = parsePushPromptState(await storage.getItem(STATE_KEY));
      await storage.setItem(STATE_KEY, JSON.stringify(dismissedNow(saved, Date.now())));
    } catch (err) {
      console.warn('[PushPrompt] saving the dismissal failed', err);
    }
  };

  const text = onPhoto ? glass.content : colors.text;
  const sub = onPhoto ? glass.contentSecondary : colors.textSecondary;

  return (
    <View
      style={[
        styles.card,
        onPhoto
          ? { backgroundColor: glass.background, borderColor: glass.border }
          : { backgroundColor: colors.surface2, borderColor: colors.border },
      ]}
      accessibilityRole="summary"
    >
      <View style={[styles.icon, { backgroundColor: colors.primary }]}>
        <Bell size={16} color={colors.white} strokeWidth={2.4} />
      </View>
      <View style={styles.copy}>
        <Text style={[styles.title, { color: text }]}>Turn on notifications</Text>
        <Text style={[styles.text, { color: sub }]}>Know right away when someone likes you, matches or writes.</Text>
      </View>
      <Pressable
        onPress={allow}
        disabled={busy}
        style={[styles.allow, { backgroundColor: colors.primary }]}
        accessibilityRole="button"
        accessibilityLabel="Allow notifications"
        accessibilityState={{ busy, disabled: busy }}
      >
        {busy ? <ActivityIndicator size="small" color={colors.white} /> : <Text style={[styles.allowText, { color: colors.white }]}>Allow</Text>}
      </Pressable>
      <Pressable onPress={dismiss} hitSlop={8} style={styles.close} accessibilityRole="button" accessibilityLabel="Dismiss">
        <X size={16} color={sub} strokeWidth={2.4} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    paddingLeft: 10,
    paddingRight: 6,
    borderRadius: radius.section,
    borderWidth: 1,
  },
  icon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: {
    flex: 1,
    gap: 1,
  },
  title: {
    ...font('extrabold', 13),
  },
  text: {
    ...font('medium', 12, 16),
  },
  allow: {
    minWidth: 60,
    height: 32,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  allowText: {
    ...font('extrabold', 13),
  },
  close: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
