import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { ChevronRight, Heart, Minus, Play, Plus, Send, Square, UserPlus, Users } from 'lucide-react-native';

import { font } from '../../../shared/theme/theme';
import { showAlert } from '../../../shared/alert/showAlert';
import { eventInsideApi, useEventMutation, useMatchPairs, useOrganizerInvites } from '../../../services/api/event';
import { useEventTabBarSpace } from '../components/EventTabBar';
import { fail, kit, ManageButton, ManageCard, toast, useEventRefresh } from '../components/ManageKit';
import { useEventContext } from '../EventThemeContext';

/**
 * For organizers: the event (start, end) and its quota, then a menu like
 * Settings. Requests, inviting, participants and matches each open a page.
 */
export default function EventManageScreen() {
  const { event, theme } = useEventContext();
  const navigation = useNavigation<any>();
  const bottom = useEventTabBarSpace();
  const refresh = useEventRefresh();
  const [quota, setQuota] = useState(event.quota);
  useEffect(() => setQuota(event.quota), [event.quota]);

  const closed = event.status === 'cancelled';
  const started = event.status === 'ongoing' || event.status === 'ended';
  const takesRequests = event.status === 'published' || event.status === 'ongoing';
  const { data: invites } = useOrganizerInvites(event.id, !closed);
  const { data: matches } = useMatchPairs(event.id, '', started);
  const waiting = invites?.items.filter((i) => i.status === 'pending' && !i.expired).length ?? 0;

  const saveQuota = useEventMutation(event.id, (q: number) => eventInsideApi.setQuota(event.id, q));
  const move = useEventMutation(event.id, (to: 'start' | 'end') => (to === 'start' ? eventInsideApi.start(event.id) : eventInsideApi.end(event.id)));
  const fill = event.quota > 0 ? Math.min(1, event.participant_count / event.quota) : 0;

  const confirmMove = (to: 'start' | 'end') =>
    showAlert(
      to === 'start' ? 'Start the event?' : 'End the event?',
      to === 'start'
        ? 'Participants can like, comment and chat from now on.'
        : 'The ranking is frozen and everyone is told, with their matches. Likes and comments close, and only chats between matches stay open. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: to === 'start' ? 'Start' : 'End',
          style: to === 'end' ? 'destructive' : 'default',
          onPress: () =>
            move.mutate(to, {
              onSuccess: () => toast(to === 'start' ? 'The event has started' : 'The event has ended'),
              onError: fail('Could not change the status'),
            }),
        },
      ]
    );

  const item = (
    label: string,
    Icon: typeof Users,
    screen: string,
    value?: string,
    badge?: number,
    first = false
  ) => (
    <TouchableOpacity
      key={screen}
      style={[styles.item, !first && { borderTopWidth: 1, borderTopColor: theme.border }]}
      onPress={() => navigation.navigate(screen)}
      accessibilityRole="button"
      accessibilityLabel={`${label}${badge ? `, ${badge} waiting` : value ? `, ${value}` : ''}`}
    >
      <View style={[styles.icon, { backgroundColor: theme.primarySoft }]}>
        <Icon size={18} color={theme.primaryText} strokeWidth={2.4} />
      </View>
      <Text style={[styles.itemLabel, { color: theme.text }]}>{label}</Text>
      {!!badge && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{badge}</Text>
        </View>
      )}
      {!!value && <Text style={[styles.value, { color: theme.textSecondary }]}>{value}</Text>}
      <ChevronRight size={18} color={theme.textSecondary} strokeWidth={2.4} />
    </TouchableOpacity>
  );
  const menu = [
    takesRequests && { label: 'Requests', icon: UserPlus, screen: 'ManageRequests', badge: event.pending_requests },
    { label: 'Invite people', icon: Send, screen: 'ManageInvite', value: waiting ? `${waiting} waiting` : undefined },
    { label: 'Participants', icon: Users, screen: 'ManageParticipants', value: String(event.participant_count) },
    started && { label: 'Matches', icon: Heart, screen: 'ManageMatches', value: matches ? String(matches.pages[0]?.matches ?? 0) : undefined },
  ].filter(Boolean) as { label: string; icon: typeof Users; screen: string; value?: string; badge?: number }[];

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={[kit.content, { paddingBottom: bottom + 12 }]}
      keyboardShouldPersistTaps="handled"
      refreshControl={refresh}
    >
      <ManageCard label="Event">
        <Text style={[styles.count, { color: theme.text }]}>
          {event.participant_count} / {event.quota}
          <Text style={[styles.countUnit, { color: theme.textSecondary }]}> people</Text>
        </Text>
        <View style={[styles.track, { backgroundColor: theme.background }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <View style={[styles.progress, { width: `${fill * 100}%`, backgroundColor: theme.primary }]} />
        </View>
        {event.status === 'published' && (
          <ManageButton
            label="Start the event"
            onPress={() => confirmMove('start')}
            busy={move.isPending}
            icon={<Play size={18} color={theme.onPrimary} strokeWidth={2.4} />}
          />
        )}
        {event.status === 'ongoing' && (
          <ManageButton
            label="End the event"
            onPress={() => confirmMove('end')}
            busy={move.isPending}
            icon={<Square size={18} color={theme.onPrimary} strokeWidth={2.4} />}
          />
        )}
        {event.status === 'ended' && <Text style={[kit.hint, { color: theme.textSecondary }]}>The event has ended. The ranking is in Info.</Text>}
        {closed && <Text style={[kit.hint, { color: theme.textSecondary }]}>The event was cancelled.</Text>}
      </ManageCard>

      {!closed && (
        <ManageCard label={`Quota (up to ${event.max_quota})`}>
          <View style={styles.stepper}>
            <TouchableOpacity
              onPress={() => setQuota((q) => Math.max(event.participant_count, q - 1, 1))}
              style={[styles.step, { backgroundColor: theme.background, borderColor: theme.border }]}
              accessibilityRole="button"
              accessibilityLabel="Fewer places"
            >
              <Minus size={20} color={theme.text} strokeWidth={2.6} />
            </TouchableOpacity>
            <Text style={[styles.quota, { color: theme.text }]} accessibilityLabel={`Quota ${quota}`}>
              {quota}
            </Text>
            <TouchableOpacity
              onPress={() => setQuota((q) => Math.min(event.max_quota, q + 1))}
              style={[styles.step, { backgroundColor: theme.background, borderColor: theme.border }]}
              accessibilityRole="button"
              accessibilityLabel="More places"
            >
              <Plus size={20} color={theme.text} strokeWidth={2.6} />
            </TouchableOpacity>
          </View>
          {quota !== event.quota && (
            <ManageButton
              label="Save quota"
              onPress={() => saveQuota.mutate(quota, { onSuccess: () => toast('Quota updated'), onError: fail('Could not change the quota') })}
              busy={saveQuota.isPending}
              ghost
            />
          )}
        </ManageCard>
      )}

      {!closed && (
        <View style={[styles.menu, { backgroundColor: theme.surface, borderColor: theme.border }]} accessibilityRole="menu">
          {menu.map((m, i) => item(m.label, m.icon, m.screen, m.value, m.badge, i === 0))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  count: { ...font('extrabold', 34, 38), letterSpacing: -0.6 },
  countUnit: { ...font('semibold', 16), letterSpacing: 0 },
  track: { height: 8, borderRadius: 999, overflow: 'hidden' },
  progress: { height: '100%', borderRadius: 999 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  step: { width: 48, height: 48, borderRadius: 999, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  quota: { ...font('extrabold', 28), flex: 1, textAlign: 'center' },
  menu: { borderRadius: 22, borderWidth: 1, overflow: 'hidden' },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, paddingHorizontal: 16 },
  icon: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  itemLabel: { ...font('bold', 15), flex: 1 },
  value: { ...font('semibold', 14) },
  badge: { minWidth: 22, height: 22, paddingHorizontal: 7, borderRadius: 999, backgroundColor: '#EF4444', alignItems: 'center', justifyContent: 'center' },
  badgeText: { ...font('extrabold', 12), color: '#FFFFFF' },
});
