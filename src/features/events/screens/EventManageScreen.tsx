import React, { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Minus, Plus, Play, Square, UserMinus, UserPlus, X } from 'lucide-react-native';

import { font } from '../../../shared/theme/theme';
import {
  apiMessage,
  eventInsideApi,
  OrganizerInvite,
  useEventMutation,
  useEventParticipants,
  useOrganizerInvites,
} from '../../../services/api/event';
import { useToastStore } from '../../../store/useToastStore';
import { useEventTabBarSpace } from '../components/EventTabBar';
import JoinRequestsCard from '../components/JoinRequestsCard';
import PersonAvatar from '../components/PersonAvatar';
import ShareLinkCard from '../components/ShareLinkCard';
import StatusPill from '../components/StatusPill';
import { useEventContext } from '../EventThemeContext';
import { showAlert } from '../../../shared/alert/showAlert';
import { isValidUsername, normalizeUsername, USERNAME_MAX, usernameInput } from '../../../shared/username';

const toast = (m: string) => useToastStore.getState().showToast(m, 'success');

function inviteLabel(i: OrganizerInvite): string {
  if (i.status === 'pending') return i.expired ? 'Expired' : 'Waiting';
  return i.status[0].toUpperCase() + i.status.slice(1);
}

/** For organizers: run the event. */
export default function EventManageScreen() {
  const { event, theme } = useEventContext();
  const bottom = useEventTabBarSpace();
  // The invitee's username, as they gave it to the organizer.
  const [username, setUsername] = useState('');
  const [notFound, setNotFound] = useState<string>();
  const [quota, setQuota] = useState(event.quota);
  useEffect(() => setQuota(event.quota), [event.quota]);
  const { data: invites } = useOrganizerInvites(event.id, true);
  const participants = useEventParticipants(event.id);

  const invite = useEventMutation(event.id, (name: string) => eventInsideApi.inviteByUsername(event.id, name));
  const decide = useEventMutation(event.id, (v: { ids: string[]; approve: boolean }) =>
    eventInsideApi.decideRequests(event.id, v.ids, v.approve)
  );
  // Requests ticked for the bar at the bottom.
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const revoke = useEventMutation(event.id, (id: string) => eventInsideApi.revokeInvite(event.id, id));
  const saveQuota = useEventMutation(event.id, (q: number) => eventInsideApi.setQuota(event.id, q));
  const removeP = useEventMutation(event.id, (entityId: string) => eventInsideApi.removeParticipant(event.id, entityId));
  const move = useEventMutation(event.id, (to: 'start' | 'end') => (to === 'start' ? eventInsideApi.start(event.id) : eventInsideApi.end(event.id)));

  const fail = (title: string) => (err: unknown) => showAlert(title, apiMessage(err, 'Please try again.'));
  const closed = event.status === 'cancelled';
  const full = event.participant_count >= event.quota;

  const card = (label: string, children: React.ReactNode, list = false) => (
    <View style={[styles.card, list && styles.listCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <Text style={[styles.label, { color: theme.textSecondary }]} accessibilityRole="header">
        {label}
      </Text>
      {children}
    </View>
  );
  const button = (label: string, onPress: () => void, opts: { busy?: boolean; disabled?: boolean; ghost?: boolean; icon?: React.ReactNode } = {}) => (
    <TouchableOpacity
      style={[
        styles.button,
        opts.ghost
          ? { backgroundColor: theme.background, borderColor: theme.border, borderWidth: 1 }
          : [styles.filled, { backgroundColor: theme.primary }],
        (opts.disabled || opts.busy) && styles.dimmed,
      ]}
      onPress={onPress}
      disabled={opts.disabled || opts.busy}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!opts.disabled, busy: !!opts.busy }}
    >
      {opts.busy ? (
        <ActivityIndicator color={opts.ghost ? theme.text : theme.onPrimary} />
      ) : (
        <>
          {opts.icon}
          <Text style={[styles.buttonText, { color: opts.ghost ? theme.text : theme.onPrimary }]}>{label}</Text>
        </>
      )}
    </TouchableOpacity>
  );
  const pill = (i: OrganizerInvite) => {
    const waiting = i.status === 'pending' && !i.expired;
    const [bg, fg] = waiting
      ? [theme.primarySoft, theme.primaryText]
      : i.status === 'accepted'
        ? [theme.successSoft, theme.success]
        : [theme.tint, theme.textSecondary];
    return <StatusPill label={inviteLabel(i)} color={fg} withDot={false} style={{ backgroundColor: bg }} />;
  };
  const fill = event.quota > 0 ? Math.min(1, event.participant_count / event.quota) : 0;

  const confirmMove = (to: 'start' | 'end') =>
    showAlert(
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

  const select = (ids: string[], on: boolean) =>
    setSelected((prev) => {
      const next = new Set(prev);
      ids.forEach((id) => (on ? next.add(id) : next.delete(id)));
      return next;
    });
  const onDecide = (ids: string[], approve: boolean) =>
    decide.mutate(
      { ids, approve },
      {
        onSuccess: (out) => {
          select(ids, false);
          if (!approve) return toast(`Rejected ${out.rejected}`);
          if (out.full > 0) {
            showAlert(`Approved ${out.approved}`, `${out.full} still waiting: the event is full. Raise the quota to approve them.`);
          } else {
            toast(`Approved ${out.approved}`);
          }
        },
        onError: fail(approve ? 'Could not approve' : 'Could not reject'),
      }
    );
  const confirmBulk = (approve: boolean) =>
    approve
      ? onDecide([...selected], true)
      : showAlert(`Reject ${selected.size}?`, 'They can ask again after a while.', [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Reject', style: 'destructive', onPress: () => onDecide([...selected], false) },
        ]);
  const takesRequests = event.status === 'published' || event.status === 'ongoing';

  return (
    <View style={styles.screen}>
      <ScrollView
        style={{ backgroundColor: theme.background }}
        contentContainerStyle={[styles.content, { paddingBottom: bottom + (selected.size ? 92 : 12) }]}
        keyboardShouldPersistTaps="handled"
      >
        {card(
          'Event',
          <>
            <Text style={[styles.count, { color: theme.text }]}>
              {event.participant_count} / {event.quota}
              <Text style={[styles.countUnit, { color: theme.textSecondary }]}> people</Text>
            </Text>
            <View style={[styles.track, { backgroundColor: theme.background }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
              <View style={[styles.progress, { width: `${fill * 100}%`, backgroundColor: theme.primary }]} />
            </View>
            {event.status === 'published' &&
              button('Start the event', () => confirmMove('start'), { busy: move.isPending, icon: <Play size={18} color={theme.onPrimary} strokeWidth={2.4} /> })}
            {event.status === 'ongoing' &&
              button('End the event', () => confirmMove('end'), { busy: move.isPending, icon: <Square size={18} color={theme.onPrimary} strokeWidth={2.4} /> })}
            {event.status === 'ended' && <Text style={[styles.hint, { color: theme.textSecondary }]}>The event has ended. The ranking is in Info.</Text>}
            {closed && <Text style={[styles.hint, { color: theme.textSecondary }]}>The event was cancelled.</Text>}
          </>
        )}

        {takesRequests && (
          <JoinRequestsCard selected={selected} onSelect={select} onDecide={onDecide} deciding={decide.isPending} full={full} />
        )}

        {!closed &&
          card(
            `Quota (up to ${event.max_quota})`,
            <>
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
              {quota !== event.quota &&
                button('Save quota', () => saveQuota.mutate(quota, { onSuccess: () => toast('Quota updated'), onError: fail('Could not change the quota') }), {
                  busy: saveQuota.isPending,
                  ghost: true,
                })}
            </>
          )}

        {!closed &&
          card(
            'Invite someone',
            <>
              {full && <Text style={[styles.hint, { color: theme.textSecondary }]}>The event is full. Raise the quota to invite more people.</Text>}
              <View
                style={[
                  styles.input,
                  styles.handle,
                  { backgroundColor: theme.background, borderColor: notFound ? '#F87171' : theme.border },
                  notFound && styles.handleBad,
                ]}
              >
                <Text style={[styles.handleAt, { color: theme.textSecondary }]}>@</Text>
                <TextInput
                  style={[styles.handleInput, { color: theme.text }]}
                  placeholder="Their Swipee username"
                  placeholderTextColor={theme.textSecondary}
                  value={username}
                  onChangeText={(text) => {
                    setUsername(usernameInput(text));
                    setNotFound(undefined);
                  }}
                  maxLength={USERNAME_MAX}
                  autoCapitalize="none"
                  autoCorrect={false}
                  spellCheck={false}
                  accessibilityLabel="Username"
                  accessibilityHint={notFound}
                />
              </View>
              {notFound && <Text style={[styles.hint, styles.hintPad, styles.notFound]}>{notFound}</Text>}
              {button(
                'Send invitation',
                () => {
                  const name = normalizeUsername(username);
                  invite.mutate(name, {
                    onSuccess: (sent) => {
                      setUsername('');
                      toast(sent.invitee ? `Invited ${sent.invitee.name}` : 'Invitation sent');
                    },
                    onError: (err: any) =>
                      err?.response?.status === 404
                        ? setNotFound(`No Swipee account has the username @${name}.`)
                        : fail('Could not invite')(err),
                  });
                },
                {
                  busy: invite.isPending,
                  disabled: !isValidUsername(normalizeUsername(username)) || full,
                  icon: <UserPlus size={18} color={theme.onPrimary} strokeWidth={2.2} />,
                }
              )}
              <Text style={[styles.hint, styles.hintPad, { color: theme.textSecondary }]}>
                They join as soon as they accept. Ask them for their username: it&apos;s on their own profile.
              </Text>
            </>
          )}

        {takesRequests && <ShareLinkCard />}

        {!!invites?.items.length &&
          card(
            'Invitations',
            <View>
              {invites.items.map((i, index) => {
                const who = i.invitee?.name;
                return (
                  <View key={i.id} style={[styles.row, index > 0 && { borderTopWidth: 1, borderTopColor: theme.border }]}>
                    <Text style={[styles.who, { color: theme.text }]} numberOfLines={1}>
                      {who}
                    </Text>
                    {pill(i)}
                    {i.status === 'pending' && !i.expired ? (
                      <TouchableOpacity
                        onPress={() => revoke.mutate(i.id, { onError: fail('Could not withdraw') })}
                        style={styles.x}
                        accessibilityRole="button"
                        accessibilityLabel={`Withdraw invitation${who ? ` for ${who}` : ''}`}
                      >
                        <X size={18} color={theme.textSecondary} strokeWidth={2.4} />
                      </TouchableOpacity>
                    ) : (
                      <View style={styles.xSpace} />
                    )}
                  </View>
                );
              })}
            </View>,
            true
          )}

        {!!participants.items.length &&
          card(
            `Participants (${participants.total})`,
            <>
              <View>
                {participants.items.map((p, index) => (
                  <View key={p.entity_id} style={[styles.row, index > 0 && { borderTopWidth: 1, borderTopColor: theme.border }]}>
                    <PersonAvatar name={p.name} uri={p.photo_url} size={40} />
                    <Text style={[styles.who, { color: theme.text }]} numberOfLines={1}>
                      {p.name}
                    </Text>
                    <TouchableOpacity
                      onPress={() =>
                        showAlert(`Remove ${p.name}?`, 'They leave the event and their likes no longer count. You can invite them again.', [
                          { text: 'Cancel', style: 'cancel' },
                          { text: 'Remove', style: 'destructive', onPress: () => removeP.mutate(p.entity_id, { onError: fail('Could not remove') }) },
                        ])
                      }
                      style={styles.x}
                      accessibilityRole="button"
                      accessibilityLabel={`Remove ${p.name}`}
                    >
                      <UserMinus size={18} color={theme.textSecondary} strokeWidth={2.2} />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
              {participants.hasNextPage && (
                <TouchableOpacity
                  style={[styles.more, { backgroundColor: theme.background }]}
                  onPress={() => participants.fetchNextPage()}
                  disabled={participants.isFetchingNextPage}
                  accessibilityRole="button"
                >
                  {participants.isFetchingNextPage ? (
                    <ActivityIndicator color={theme.text} />
                  ) : (
                    <Text style={[styles.moreText, { color: theme.text }]}>
                      Show more ({participants.total - participants.items.length} more)
                    </Text>
                  )}
                </TouchableOpacity>
              )}
            </>,
            true
          )}
      </ScrollView>
      {selected.size > 0 && (
        <View
          style={[styles.bar, { bottom: bottom + 8, backgroundColor: theme.surface, borderColor: theme.border }]}
          accessibilityRole="toolbar"
          accessibilityLabel={`${selected.size} selected`}
        >
          <Text style={[styles.barText, { color: theme.text }]}>{selected.size} selected</Text>
          <TouchableOpacity
            style={[styles.barButton, { borderColor: theme.borderStrong, borderWidth: 1.5 }]}
            onPress={() => confirmBulk(false)}
            disabled={decide.isPending}
            accessibilityRole="button"
          >
            <Text style={[styles.buttonText, { color: theme.text }]}>Reject</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.barButton, { backgroundColor: theme.primary }, (decide.isPending || full) && styles.dimmed]}
            onPress={() => confirmBulk(true)}
            disabled={decide.isPending || full}
            accessibilityRole="button"
          >
            {decide.isPending ? (
              <ActivityIndicator color={theme.onPrimary} />
            ) : (
              <Text style={[styles.buttonText, { color: theme.onPrimary }]}>Approve</Text>
            )}
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  bar: {
    position: 'absolute',
    left: 10,
    right: 10,
    padding: 12,
    borderRadius: 24,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    elevation: 8,
  },
  barText: { ...font('extrabold', 14), flex: 1, paddingLeft: 6 },
  barButton: { height: 42, paddingHorizontal: 18, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  content: { paddingHorizontal: 10, paddingTop: 12, gap: 10 },
  card: { borderRadius: 22, borderWidth: 1, padding: 18, gap: 14 },
  listCard: { paddingTop: 14, paddingRight: 10, paddingBottom: 10, gap: 4 },
  label: { ...font('bold', 12), letterSpacing: 1, textTransform: 'uppercase' },
  count: { ...font('extrabold', 34, 38), letterSpacing: -0.6 },
  countUnit: { ...font('semibold', 16), letterSpacing: 0 },
  track: { height: 8, borderRadius: 999, overflow: 'hidden' },
  progress: { height: '100%', borderRadius: 999 },
  button: { height: 48, borderRadius: 999, paddingHorizontal: 20, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' },
  filled: {
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 4,
  },
  dimmed: { opacity: 0.45 },
  buttonText: { ...font('extrabold', 15) },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  step: { width: 48, height: 48, borderRadius: 999, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  quota: { ...font('extrabold', 28), flex: 1, textAlign: 'center' },
  input: { ...font('medium', 15), height: 48, borderWidth: 1, borderRadius: 999, paddingHorizontal: 16 },
  handle: { flexDirection: 'row', alignItems: 'center' },
  handleBad: { borderWidth: 1.5 },
  handleAt: { ...font('bold', 15), marginRight: 2 },
  handleInput: { ...font('semibold', 15), flex: 1, minWidth: 0, height: '100%', padding: 0 },
  notFound: { color: '#FCA5A5', ...font('semibold', 13, 18) },
  hint: { ...font('medium', 13, 18) },
  hintPad: { marginTop: -8, marginHorizontal: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56 },
  who: { ...font('bold', 15), flex: 1, minWidth: 0 },
  x: { width: 44, height: 44, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  xSpace: { width: 44 },
  more: { height: 44, marginTop: 4, marginRight: 8, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  moreText: { ...font('extrabold', 14) },
});
