import React, { useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { RefreshControl } from '../../../shared/components/RefreshControl';
import { useNavigation } from '@react-navigation/native';
import { CalendarHeart } from 'lucide-react-native';

import { ScreenLayout } from '../../../shared/components/layout/ScreenLayout';
import { useTheme } from '../../../shared/hooks/useTheme';
import { font } from '../../../shared/theme/theme';
import {
  apiMessage,
  EventSummary,
  useAcceptEventInvite,
  useDeclineEventInvite,
  useMyEvents,
  useRequestToJoin,
} from '../../../services/api/event';
import EventCard from '../components/EventCard';
import JoinRequestButton from '../components/JoinRequestButton';
import { eventTheme } from '../theme';
import { showAlert } from '../../../shared/alert/showAlert';

/** Invitations, your events, the events you organize, and public events to request. */
export default function EventsScreen() {
  const navigation = useNavigation<any>();
  const { colors } = useTheme();
  const { data, isLoading, isError, refetch, isRefetching } = useMyEvents();
  const accept = useAcceptEventInvite();
  const decline = useDeclineEventInvite();
  const request = useRequestToJoin();
  const [working, setWorking] = useState<string | null>(null);

  const open = (event: EventSummary) => navigation.navigate('EventMode', { eventId: event.id });

  const onAccept = (inviteId: string) => {
    setWorking(inviteId);
    accept.mutate(inviteId, {
      onSuccess: ({ event_id }) => navigation.navigate('EventMode', { eventId: event_id }),
      onError: (err) => showAlert('Could not join', apiMessage(err, 'Please try again.')),
      onSettled: () => setWorking(null),
    });
  };
  const onRequest = (eventId: string) => {
    setWorking(eventId);
    request.mutate(eventId, {
      onError: (err) => showAlert('Could not send your request', apiMessage(err, 'Please try again.')),
      onSettled: () => setWorking(null),
    });
  };
  const onDecline = (inviteId: string) =>
    showAlert('Decline the invitation?', 'You can only join again with a new invitation.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Decline',
        style: 'destructive',
        onPress: () => decline.mutate(inviteId, { onError: (err) => showAlert('Error', apiMessage(err, 'Please try again.')) }),
      },
    ]);

  const section = (title: string, events: EventSummary[]) =>
    events.length > 0 && (
      <View style={styles.section}>
        <Text style={[styles.label, { color: colors.textSecondary }]} accessibilityRole="header">
          {title}
        </Text>
        {events.map((e) => (
          <EventCard key={e.id} event={e} onPress={() => open(e)} />
        ))}
      </View>
    );

  const empty =
    data && !data.invitations.length && !data.participating.length && !data.organizing.length && !data.public.length;

  return (
    <ScreenLayout>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]} accessibilityRole="header">
          Events
        </Text>
      </View>
      {isLoading ? (
        <ActivityIndicator style={styles.center} color={colors.primary} />
      ) : isError ? (
        <View style={styles.center}>
          <Text style={[styles.emptyText, { color: colors.textSecondary }]}>Could not load your events.</Text>
          <TouchableOpacity
            onPress={() => refetch()}
            style={[styles.retry, { backgroundColor: colors.surface2, borderColor: colors.border }]}
            accessibilityRole="button"
          >
            <Text style={[styles.retryText, { color: colors.text }]}>Try again</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={colors.textSecondary} />}
        >
          {empty && (
            <View style={styles.center}>
              <View style={[styles.emptyIcon, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <CalendarHeart size={28} color={colors.text} />
              </View>
              <Text style={[styles.emptyTitle, { color: colors.text }]}>No events yet</Text>
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                Public events, and events you&apos;re invited to, show here.
              </Text>
            </View>
          )}
          {!!data?.invitations.length && (
            <View style={styles.section}>
              <Text style={[styles.label, { color: colors.textSecondary }]} accessibilityRole="header">
                Invitations
              </Text>
              {data.invitations.map((inv) => {
                const theme = eventTheme(inv.event.primary_color, inv.event.secondary_color);
                const joining = working === inv.invite_id;
                return (
                  <EventCard
                    key={inv.invite_id}
                    event={inv.event}
                    footer={
                      <View style={styles.actions}>
                        <TouchableOpacity
                          style={[styles.button, styles.outline, { borderColor: theme.borderStrong }]}
                          onPress={() => onDecline(inv.invite_id)}
                          accessibilityRole="button"
                          accessibilityLabel={`Decline ${inv.event.title}`}
                        >
                          <Text style={[styles.buttonText, { color: theme.text }]}>Decline</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[styles.button, { backgroundColor: theme.primary }]}
                          onPress={() => onAccept(inv.invite_id)}
                          disabled={joining}
                          accessibilityRole="button"
                          accessibilityLabel={`Join ${inv.event.title}`}
                          accessibilityState={{ busy: joining }}
                        >
                          {joining ? (
                            <ActivityIndicator color={theme.onPrimary} />
                          ) : (
                            <Text style={[styles.buttonText, { color: theme.onPrimary }]}>Join</Text>
                          )}
                        </TouchableOpacity>
                      </View>
                    }
                  />
                );
              })}
            </View>
          )}
          {section('Your events', data?.participating ?? [])}
          {section('You organize', data?.organizing ?? [])}
          {!!data?.public.length && (
            <View style={styles.section}>
              <Text style={[styles.label, { color: colors.textSecondary }]} accessibilityRole="header">
                Public events
              </Text>
              {data.public.map(({ event, my_request }) => (
                <EventCard
                  key={event.id}
                  event={event}
                  onPress={() => open(event)}
                  footer={
                    <JoinRequestButton
                      theme={eventTheme(event.primary_color, event.secondary_color)}
                      request={my_request}
                      busy={working === event.id}
                      onRequest={() => onRequest(event.id)}
                    />
                  }
                />
              ))}
            </View>
          )}
        </ScrollView>
      )}
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 14,
    paddingBottom: 6,
    paddingHorizontal: 16,
  },
  title: { ...font('extrabold', 28, 34), letterSpacing: -0.5 },
  content: { paddingHorizontal: 10, paddingTop: 10, paddingBottom: 120, gap: 10 },
  section: { gap: 10 },
  label: {
    ...font('bold', 12),
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginTop: 4,
    marginHorizontal: 6,
  },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, minHeight: 300 },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: { ...font('extrabold', 18, 24), marginTop: 14 },
  emptyText: { ...font('medium', 14, 20), textAlign: 'center', marginTop: 6 },
  retry: {
    marginTop: 14,
    minHeight: 44,
    paddingHorizontal: 20,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  retryText: { ...font('extrabold', 15) },
  actions: { flexDirection: 'row', gap: 8 },
  button: { flex: 1, height: 44, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  outline: { borderWidth: 1.5 },
  buttonText: { ...font('extrabold', 15) },
});
