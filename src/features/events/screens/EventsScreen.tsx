import React, { useState } from 'react';
import { ActivityIndicator, Alert, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { CalendarHeart, X } from 'lucide-react-native';

import { ScreenLayout } from '../../../shared/components/layout/ScreenLayout';
import { useTheme } from '../../../shared/hooks/useTheme';
import {
  apiMessage,
  EventSummary,
  useAcceptEventInvite,
  useDeclineEventInvite,
  useMyEvents,
} from '../../../services/api/event';
import EventCard from '../components/EventCard';
import { textOn } from '../theme';

/** Invitations, events you take part in, and events you organize. */
export default function EventsScreen() {
  const navigation = useNavigation<any>();
  const { colors } = useTheme();
  const { data, isLoading, isError, refetch, isRefetching } = useMyEvents();
  const accept = useAcceptEventInvite();
  const decline = useDeclineEventInvite();
  const [working, setWorking] = useState<string | null>(null);

  const open = (event: EventSummary) => navigation.navigate('EventMode', { eventId: event.id });

  const onAccept = (inviteId: string) => {
    setWorking(inviteId);
    accept.mutate(inviteId, {
      onSuccess: ({ event_id }) => navigation.navigate('EventMode', { eventId: event_id }),
      onError: (err) => Alert.alert('Could not join', apiMessage(err, 'Please try again.')),
      onSettled: () => setWorking(null),
    });
  };
  const onDecline = (inviteId: string) =>
    Alert.alert('Decline the invitation?', 'You can only join again with a new invitation.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Decline',
        style: 'destructive',
        onPress: () => decline.mutate(inviteId, { onError: (err) => Alert.alert('Error', apiMessage(err, 'Please try again.')) }),
      },
    ]);

  const section = (title: string, events: EventSummary[]) =>
    events.length > 0 && (
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>{title}</Text>
        {events.map((e) => (
          <EventCard key={e.id} event={e} onPress={() => open(e)} />
        ))}
      </View>
    );

  const empty = data && !data.invitations.length && !data.participating.length && !data.organizing.length;

  return (
    <ScreenLayout>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Events</Text>
        <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={12} accessibilityLabel="Close">
          <X size={24} color={colors.text} />
        </TouchableOpacity>
      </View>
      {isLoading ? (
        <ActivityIndicator style={styles.center} color={colors.primary} />
      ) : isError ? (
        <View style={styles.center}>
          <Text style={{ color: colors.textSecondary }}>Could not load your events.</Text>
          <TouchableOpacity onPress={() => refetch()} style={{ marginTop: 12 }}>
            <Text style={{ color: colors.primary, fontWeight: '700' }}>Try again</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} />}
        >
          {empty && (
            <View style={styles.center}>
              <CalendarHeart size={44} color={colors.textSecondary} />
              <Text style={[styles.emptyTitle, { color: colors.text }]}>No events yet</Text>
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                When an organizer invites you to an event, it shows here.
              </Text>
            </View>
          )}
          {!!data?.invitations.length && (
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>INVITATIONS</Text>
              {data.invitations.map((inv) => {
                const fg = textOn(inv.event.primary_color);
                return (
                  <EventCard
                    key={inv.invite_id}
                    event={inv.event}
                    footer={
                      <View style={styles.actions}>
                        <TouchableOpacity
                          style={[styles.button, styles.ghost, { borderColor: textOn(inv.event.secondary_color) }]}
                          onPress={() => onDecline(inv.invite_id)}
                        >
                          <Text style={[styles.buttonText, { color: textOn(inv.event.secondary_color) }]}>Decline</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[styles.button, { backgroundColor: inv.event.primary_color }]}
                          onPress={() => onAccept(inv.invite_id)}
                          disabled={working === inv.invite_id}
                        >
                          {working === inv.invite_id ? (
                            <ActivityIndicator color={fg} />
                          ) : (
                            <Text style={[styles.buttonText, { color: fg }]}>Join</Text>
                          )}
                        </TouchableOpacity>
                      </View>
                    }
                  />
                );
              })}
            </View>
          )}
          {section('YOUR EVENTS', data?.participating ?? [])}
          {section('YOU ORGANIZE', data?.organizing ?? [])}
        </ScrollView>
      )}
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 12 },
  title: { fontSize: 28, fontWeight: '800' },
  content: { paddingHorizontal: 20, paddingBottom: 120 },
  section: { marginTop: 8 },
  sectionTitle: { fontSize: 12, fontWeight: '700', letterSpacing: 0.5, marginBottom: 10 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, minHeight: 300 },
  emptyTitle: { fontSize: 18, fontWeight: '700', marginTop: 12 },
  emptyText: { fontSize: 14, textAlign: 'center', marginTop: 6 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 10 },
  button: { flex: 1, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  ghost: { borderWidth: 1 },
  buttonText: { fontSize: 15, fontWeight: '700' },
});
