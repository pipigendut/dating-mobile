import React from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { CalendarHeart } from 'lucide-react-native';

import { ScreenLayout } from '../../../shared/components/layout/ScreenLayout';
import { useTheme } from '../../../shared/hooks/useTheme';
import { font } from '../../../shared/theme/theme';
import { showAlert } from '../../../shared/alert/showAlert';
import { apiMessage, useCancelRequest, useRequestByShareLink, useShareLinkPreview } from '../../../services/api/event';
import EventCard from '../components/EventCard';
import JoinRequestButton from '../components/JoinRequestButton';
import { eventTheme } from '../theme';

/**
 * An event's share link: the event, then a request to join (the organizers
 * approve). Someone already in it, invited or organizing opens the event.
 */
export default function EventInviteLinkScreen() {
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  const { colors } = useTheme();
  const token: string = route.params?.token ?? '';
  const { data: event, isLoading, error } = useShareLinkPreview(token);
  const request = useRequestByShareLink();
  const cancel = useCancelRequest();
  const fail = (title: string) => (err: unknown) => showAlert(title, apiMessage(err, 'Please try again.'));

  const theme = event ? eventTheme(event.primary_color, event.secondary_color) : null;
  const inside = event && event.my_role !== 'visitor';
  const closed = event && !['published', 'ongoing'].includes(event.status);

  return (
    <ScreenLayout withPadding>
      <ScrollView contentContainerStyle={styles.main}>
        <View style={styles.intro}>
          <View style={[styles.icon, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <CalendarHeart size={28} color={colors.text} strokeWidth={2} />
          </View>
          <Text style={[styles.title, { color: colors.text }]} accessibilityRole="header">
            {event?.visibility === 'private' ? 'A private event' : 'An event for you'}
          </Text>
        </View>
        {isLoading ? (
          <ActivityIndicator color={colors.primary} />
        ) : error || !event || !theme ? (
          <Text style={[styles.problem, { color: colors.textSecondary }]}>
            {apiMessage(error, 'This link no longer works. Ask the organizer for the current one.')}
          </Text>
        ) : (
          <>
            <EventCard event={event} large />
            {inside ? (
              <TouchableOpacity
                style={[styles.open, { backgroundColor: theme.primary }]}
                onPress={() => navigation.replace('EventMode', { eventId: event.id })}
                accessibilityRole="button"
              >
                <Text style={[styles.openText, { color: theme.onPrimary }]}>Open the event</Text>
              </TouchableOpacity>
            ) : closed ? (
              <Text style={[styles.problem, { color: colors.textSecondary }]}>This event no longer takes new people.</Text>
            ) : (
              <>
                <Text style={[styles.lead, { color: colors.text }]}>Someone shared this event with you.</Text>
                <JoinRequestButton
                  theme={theme}
                  request={event.my_request}
                  busy={request.isPending || cancel.isPending}
                  onRequest={() => request.mutate(token, { onError: fail('Could not send your request') })}
                  onCancel={() => cancel.mutate(event.id, { onError: fail('Could not cancel') })}
                  explain
                />
              </>
            )}
          </>
        )}
      </ScrollView>
      <TouchableOpacity onPress={() => navigation.navigate('Main')} style={styles.later} accessibilityRole="button">
        <Text style={[styles.laterText, { color: colors.textSecondary }]}>Not now</Text>
      </TouchableOpacity>
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  main: { flexGrow: 1, justifyContent: 'center', gap: 18, paddingVertical: 24 },
  intro: { alignItems: 'center', gap: 14 },
  icon: { width: 64, height: 64, borderRadius: 999, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  title: { ...font('extrabold', 28, 34), letterSpacing: -0.5, textAlign: 'center' },
  lead: { ...font('bold', 15, 21), textAlign: 'center' },
  problem: { ...font('medium', 15, 22), textAlign: 'center' },
  open: { height: 54, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  openText: { ...font('extrabold', 16) },
  later: { height: 48, alignItems: 'center', justifyContent: 'center', marginBottom: 28 },
  laterText: { ...font('bold', 15) },
});
