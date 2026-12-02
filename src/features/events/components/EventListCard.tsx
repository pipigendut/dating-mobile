import React, { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';

import { font } from '../../../shared/theme/theme';
import { showAlert } from '../../../shared/alert/showAlert';
import { EventListItem, EventSection, useAcceptEventInvite, useDeclineEventInvite, useRequestToJoin } from '../../../services/api/event';
import { apiMessage } from '../../../lib/apiError';
import { eventTheme } from '../theme';
import EventCard from './EventCard';
import JoinRequestButton from './JoinRequestButton';

/**
 * An event under Events, with what its section lets you do: an invitation
 * has Decline and Accept (in at once, no approval), a public event Request
 * to join (or where the request stands).
 */
export default function EventListCard({ item, section }: { item: EventListItem; section: EventSection }) {
  const navigation = useNavigation<any>();
  const accept = useAcceptEventInvite();
  const decline = useDeclineEventInvite();
  const request = useRequestToJoin();
  const [busy, setBusy] = useState(false);
  const { event } = item;
  const theme = eventTheme(event.primary_color, event.secondary_color);
  const fail = (what: string) => (err: unknown) => showAlert(what, apiMessage(err, 'Please try again.'));

  const onAccept = () => {
    if (!item.invite_id) return;
    setBusy(true);
    accept.mutate(item.invite_id, {
      onSuccess: ({ event_id }) => navigation.navigate('EventMode', { eventId: event_id }),
      onError: fail('Could not accept'),
      onSettled: () => setBusy(false),
    });
  };
  const onDecline = () =>
    showAlert('Decline the invitation?', 'You can only join again with a new invitation.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Decline', style: 'destructive', onPress: () => item.invite_id && decline.mutate(item.invite_id, { onError: fail('Could not decline') }) },
    ]);

  let footer: React.ReactNode = null;
  if (section === 'invitations') {
    footer = (
      <View style={styles.actions}>
        <TouchableOpacity
          style={[styles.button, styles.outline, { borderColor: theme.borderStrong }]}
          onPress={onDecline}
          accessibilityRole="button"
          accessibilityLabel={`Decline ${event.title}`}
        >
          <Text style={[styles.buttonText, { color: theme.text }]}>Decline</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.button, { backgroundColor: theme.primary }]}
          onPress={onAccept}
          disabled={busy}
          accessibilityRole="button"
          accessibilityLabel={`Accept ${event.title}`}
          accessibilityState={{ busy }}
        >
          {busy ? <ActivityIndicator color={theme.onPrimary} /> : <Text style={[styles.buttonText, { color: theme.onPrimary }]}>Accept</Text>}
        </TouchableOpacity>
      </View>
    );
  } else if (section === 'public') {
    footer = (
      <JoinRequestButton
        theme={theme}
        request={item.my_request}
        busy={request.isPending}
        onRequest={() => request.mutate(event.id, { onError: fail('Could not send your request') })}
      />
    );
  }

  return (
    <EventCard
      event={event}
      organizer={item.organizer}
      count={item.participant_count}
      onPress={() => navigation.navigate('EventMode', { eventId: event.id })}
      footer={footer}
    />
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', gap: 8 },
  button: { flex: 1, height: 44, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  outline: { borderWidth: 1.5 },
  buttonText: { ...font('extrabold', 15) },
});
