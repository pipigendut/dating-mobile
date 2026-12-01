import React, { useState } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { UserPlus, X } from 'lucide-react-native';

import { font } from '../../../shared/theme/theme';
import { eventInsideApi, OrganizerInvite, useEventMutation, useOrganizerInvites } from '../../../services/api/event';
import { isValidUsername, normalizeUsername, USERNAME_MAX, usernameInput } from '../../../shared/username';
import { fail, kit, ManageButton, ManageCard, ManagePage, toast } from '../components/ManageKit';
import InviteCodeCard from '../components/InviteCodeCard';
import StatusPill from '../components/StatusPill';
import { useEventContext } from '../EventThemeContext';

function inviteLabel(i: OrganizerInvite): string {
  if (i.status === 'pending') return i.expired ? 'Expired' : 'Waiting';
  return i.status[0].toUpperCase() + i.status.slice(1);
}

/** Bringing people in: an invitation by username (accepted, no approval), the invite code (a request to approve), and the invitations sent. */
export default function ManageInviteScreen() {
  const { event, theme } = useEventContext();
  // The invitee's username, as they gave it to the organizer.
  const [username, setUsername] = useState('');
  const [notFound, setNotFound] = useState<string>();
  const { data: invites } = useOrganizerInvites(event.id, true);
  const invite = useEventMutation(event.id, (name: string) => eventInsideApi.inviteByUsername(event.id, name));
  const revoke = useEventMutation(event.id, (id: string) => eventInsideApi.revokeInvite(event.id, id));
  const full = event.participant_count >= event.quota;
  const takesRequests = event.status === 'published' || event.status === 'ongoing';

  const pill = (i: OrganizerInvite) => {
    const waiting = i.status === 'pending' && !i.expired;
    const [bg, fg] = waiting
      ? [theme.primarySoft, theme.primaryText]
      : i.status === 'accepted'
        ? [theme.successSoft, theme.success]
        : [theme.tint, theme.textSecondary];
    return <StatusPill label={inviteLabel(i)} color={fg} withDot={false} style={{ backgroundColor: bg }} />;
  };
  const send = () => {
    const name = normalizeUsername(username);
    invite.mutate(name, {
      onSuccess: (sent) => {
        setUsername('');
        toast(sent.invitee ? `Invited ${sent.invitee.name}` : 'Invitation sent');
      },
      onError: (err: any) =>
        err?.response?.status === 404 ? setNotFound(`No Swipee account has the username @${name}.`) : fail('Could not invite')(err),
    });
  };

  return (
    <ManagePage title="Invite people">
      <ManageCard label="Invite by username">
        {full && <Text style={[kit.hint, { color: theme.textSecondary }]}>The event is full. Raise the quota to invite more people.</Text>}
        <View
          style={[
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
        {notFound && <Text style={[kit.hint, styles.hintPad, styles.notFound]}>{notFound}</Text>}
        <ManageButton
          label="Send invitation"
          onPress={send}
          busy={invite.isPending}
          disabled={!isValidUsername(normalizeUsername(username)) || full}
          icon={<UserPlus size={18} color={theme.onPrimary} strokeWidth={2.2} />}
        />
        <Text style={[kit.hint, styles.hintPad, { color: theme.textSecondary }]}>
          They join as soon as they accept. Ask them for their username: it&apos;s on their own profile.
        </Text>
      </ManageCard>

      {takesRequests && <InviteCodeCard />}

      {!!invites?.items.length && (
        <ManageCard label="Invitations" list>
          <View>
            {invites.items.map((i, index) => {
              const who = i.invitee?.name;
              return (
                <View key={i.id} style={[kit.row, index > 0 && { borderTopWidth: 1, borderTopColor: theme.border }]}>
                  <Text style={[kit.who, { color: theme.text }]} numberOfLines={1}>
                    {who}
                  </Text>
                  {pill(i)}
                  {i.status === 'pending' && !i.expired ? (
                    <TouchableOpacity
                      onPress={() => revoke.mutate(i.id, { onError: fail('Could not withdraw') })}
                      style={kit.x}
                      accessibilityRole="button"
                      accessibilityLabel={`Withdraw invitation${who ? ` for ${who}` : ''}`}
                    >
                      <X size={18} color={theme.textSecondary} strokeWidth={2.4} />
                    </TouchableOpacity>
                  ) : (
                    <View style={kit.xSpace} />
                  )}
                </View>
              );
            })}
          </View>
        </ManageCard>
      )}
    </ManagePage>
  );
}

const styles = StyleSheet.create({
  handle: { ...font('medium', 15), height: 48, borderWidth: 1, borderRadius: 999, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center' },
  handleBad: { borderWidth: 1.5 },
  handleAt: { ...font('bold', 15), marginRight: 2 },
  handleInput: { ...font('semibold', 15), flex: 1, minWidth: 0, height: '100%', padding: 0 },
  notFound: { color: '#FCA5A5', ...font('semibold', 13, 18) },
  hintPad: { marginTop: -8, marginHorizontal: 4 },
});
