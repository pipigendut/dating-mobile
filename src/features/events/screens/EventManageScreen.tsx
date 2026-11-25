import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, Share, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Link2, Mail, Minus, Plus, UserMinus, X } from 'lucide-react-native';

import {
  apiMessage,
  eventInsideApi,
  OrganizerInvite,
  useEventMutation,
  useEventParticipants,
  useOrganizerInvites,
} from '../../../services/api/event';
import { useToastStore } from '../../../store/useToastStore';
import PersonAvatar from '../components/PersonAvatar';
import { useEventContext } from '../EventThemeContext';

const toast = (m: string) => useToastStore.getState().showToast(m, 'success');

function inviteLabel(i: OrganizerInvite): string {
  if (i.status === 'pending') return i.expired ? 'Expired' : 'Waiting';
  return i.status[0].toUpperCase() + i.status.slice(1);
}

/** For organizers: run the event. */
export default function EventManageScreen() {
  const { event, theme } = useEventContext();
  const [email, setEmail] = useState('');
  const [quota, setQuota] = useState(event.quota);
  useEffect(() => setQuota(event.quota), [event.quota]);
  const { data: invites } = useOrganizerInvites(event.id, true);
  const participants = useEventParticipants(event.id);

  const invite = useEventMutation(event.id, (e: string) => eventInsideApi.inviteByEmail(event.id, e));
  const link = useEventMutation(event.id, () => eventInsideApi.createLink(event.id));
  const revoke = useEventMutation(event.id, (id: string) => eventInsideApi.revokeInvite(event.id, id));
  const saveQuota = useEventMutation(event.id, (q: number) => eventInsideApi.setQuota(event.id, q));
  const removeP = useEventMutation(event.id, (entityId: string) => eventInsideApi.removeParticipant(event.id, entityId));
  const move = useEventMutation(event.id, (to: 'start' | 'end') => (to === 'start' ? eventInsideApi.start(event.id) : eventInsideApi.end(event.id)));

  const fail = (title: string) => (err: unknown) => Alert.alert(title, apiMessage(err, 'Please try again.'));
  const closed = event.status === 'cancelled';
  const full = event.participant_count >= event.quota;

  const card = (children: React.ReactNode) => (
    <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>{children}</View>
  );
  const button = (label: string, onPress: () => void, opts: { busy?: boolean; disabled?: boolean; ghost?: boolean; icon?: React.ReactNode } = {}) => (
    <TouchableOpacity
      style={[
        styles.button,
        opts.ghost ? { borderColor: theme.primary, borderWidth: 1 } : { backgroundColor: theme.primary },
        (opts.disabled || opts.busy) && { opacity: 0.5 },
      ]}
      onPress={onPress}
      disabled={opts.disabled || opts.busy}
    >
      {opts.busy ? (
        <ActivityIndicator color={opts.ghost ? theme.primary : theme.onPrimary} />
      ) : (
        <>
          {opts.icon}
          <Text style={[styles.buttonText, { color: opts.ghost ? theme.primary : theme.onPrimary }]}>{label}</Text>
        </>
      )}
    </TouchableOpacity>
  );

  const confirmMove = (to: 'start' | 'end') =>
    Alert.alert(
      to === 'start' ? 'Start the event?' : 'End the event?',
      to === 'start'
        ? 'Participants can like and comment from now on.'
        : 'The ranking is frozen and everyone is told. Likes, comments and chats close. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: to === 'start' ? 'Start' : 'End',
          style: to === 'end' ? 'destructive' : 'default',
          onPress: () => move.mutate(to, { onSuccess: () => toast(to === 'start' ? 'The event has started' : 'The event has ended'), onError: fail('Could not change the status') }),
        },
      ]
    );

  const shareLink = () =>
    link.mutate(undefined, {
      onSuccess: async (l) => {
        await Share.share({ message: `You're invited to ${event.title} on Swipee: ${l.url}` }).catch(() => undefined);
      },
      onError: fail('Could not make a link'),
    });

  return (
    <ScrollView style={{ backgroundColor: theme.background }} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      {card(
        <>
          <Text style={[styles.heading, { color: theme.textSecondary }]}>EVENT</Text>
          <Text style={[styles.big, { color: theme.text }]}>
            {event.participant_count} / {event.quota} people
          </Text>
          {event.status === 'published' && button('Start the event', () => confirmMove('start'), { busy: move.isPending })}
          {event.status === 'ongoing' && button('End the event', () => confirmMove('end'), { busy: move.isPending })}
          {event.status === 'ended' && <Text style={{ color: theme.textSecondary }}>The event has ended. The ranking is in Info.</Text>}
          {closed && <Text style={{ color: theme.textSecondary }}>The event was cancelled.</Text>}
        </>
      )}

      {!closed &&
        card(
          <>
            <Text style={[styles.heading, { color: theme.textSecondary }]}>QUOTA (UP TO {event.max_quota})</Text>
            <View style={styles.stepper}>
              <TouchableOpacity onPress={() => setQuota((q) => Math.max(event.participant_count, q - 1, 1))} style={[styles.step, { borderColor: theme.border }]} accessibilityLabel="Fewer places">
                <Minus size={18} color={theme.text} />
              </TouchableOpacity>
              <Text style={[styles.big, { color: theme.text }]}>{quota}</Text>
              <TouchableOpacity onPress={() => setQuota((q) => Math.min(event.max_quota, q + 1))} style={[styles.step, { borderColor: theme.border }]} accessibilityLabel="More places">
                <Plus size={18} color={theme.text} />
              </TouchableOpacity>
            </View>
            {quota !== event.quota &&
              button('Save quota', () => saveQuota.mutate(quota, { onSuccess: () => toast('Quota updated'), onError: fail('Could not change the quota') }), { busy: saveQuota.isPending })}
          </>
        )}

      {!closed &&
        card(
          <>
            <Text style={[styles.heading, { color: theme.textSecondary }]}>INVITE</Text>
            {full && <Text style={{ color: theme.textSecondary }}>The event is full. Raise the quota to invite more people.</Text>}
            <TextInput
              style={[styles.input, { color: theme.text, borderColor: theme.border }]}
              placeholder="Their Swipee account email"
              placeholderTextColor={theme.textSecondary}
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
            />
            {button(
              'Send invitation',
              () =>
                invite.mutate(email.trim(), {
                  onSuccess: () => {
                    setEmail('');
                    toast('Invitation sent');
                  },
                  onError: fail('Could not invite'),
                }),
              { busy: invite.isPending, disabled: !email.includes('@') || full, icon: <Mail size={16} color={theme.onPrimary} /> }
            )}
            {button('Share a single-use link', shareLink, { busy: link.isPending, ghost: true, disabled: full, icon: <Link2 size={16} color={theme.primary} /> })}
            <Text style={[styles.hint, { color: theme.textSecondary }]}>
              A link works once, for one person with a Swipee account, for 7 days.
            </Text>
          </>
        )}

      {!!invites?.items.length &&
        card(
          <>
            <Text style={[styles.heading, { color: theme.textSecondary }]}>INVITATIONS</Text>
            {invites.items.map((i) => (
              <View key={i.id} style={[styles.row, { borderBottomColor: theme.border }]}>
                <Text style={{ color: theme.text, flex: 1 }} numberOfLines={1}>
                  {i.kind === 'link' ? (i.used_by ? `Link · ${i.used_by.name}` : 'Link') : i.invitee?.name}
                </Text>
                <Text style={{ color: theme.textSecondary, fontSize: 13 }}>{inviteLabel(i)}</Text>
                {i.status === 'pending' && !i.expired && (
                  <TouchableOpacity onPress={() => revoke.mutate(i.id, { onError: fail('Could not withdraw') })} accessibilityLabel="Withdraw invitation" hitSlop={8}>
                    <X size={18} color={theme.textSecondary} />
                  </TouchableOpacity>
                )}
              </View>
            ))}
          </>
        )}

      {!!participants.items.length &&
        card(
          <>
            <Text style={[styles.heading, { color: theme.textSecondary }]}>PARTICIPANTS ({participants.total})</Text>
            {participants.items.map((p) => (
              <View key={p.entity_id} style={[styles.row, { borderBottomColor: theme.border }]}>
                <PersonAvatar name={p.name} uri={p.photo_url} size={34} />
                <Text style={{ color: theme.text, flex: 1 }}>{p.name}</Text>
                <TouchableOpacity
                  onPress={() =>
                    Alert.alert(`Remove ${p.name}?`, 'They leave the event and their likes no longer count. You can invite them again.', [
                      { text: 'Cancel', style: 'cancel' },
                      { text: 'Remove', style: 'destructive', onPress: () => removeP.mutate(p.entity_id, { onError: fail('Could not remove') }) },
                    ])
                  }
                  accessibilityLabel={`Remove ${p.name}`}
                  hitSlop={8}
                >
                  <UserMinus size={18} color={theme.textSecondary} />
                </TouchableOpacity>
              </View>
            ))}
            {participants.hasNextPage &&
              button(`Show more (${participants.total - participants.items.length} more)`, () => participants.fetchNextPage(), {
                ghost: true,
                busy: participants.isFetchingNextPage,
              })}
          </>
        )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingBottom: 120, gap: 12 },
  card: { borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, padding: 16, gap: 10 },
  heading: { fontSize: 12, fontWeight: '700', letterSpacing: 0.5 },
  big: { fontSize: 22, fontWeight: '800' },
  button: { height: 46, borderRadius: 23, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' },
  buttonText: { fontSize: 15, fontWeight: '700' },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 20 },
  step: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  input: { height: 46, borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, fontSize: 15 },
  hint: { fontSize: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth },
});
