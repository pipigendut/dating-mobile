import React from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { UseQueryResult } from '@tanstack/react-query';
import { ChevronLeft } from 'lucide-react-native';

import { ScreenLayout } from '../../../shared/components/layout/ScreenLayout';
import { useTheme } from '../../../shared/hooks/useTheme';
import { font } from '../../../shared/theme/theme';
import { showAlert } from '../../../shared/alert/showAlert';
import { EventDetail, useCancelRequest } from '../../../services/api/event';
import { apiMessage } from '../../../lib/apiError';
import EventCard from './EventCard';
import JoinRequestButton from './JoinRequestButton';
import { eventTheme } from '../theme';

/**
 * An event someone reached from outside its lists (an invite code, a shared
 * link): the event, then a request to join that its organizers approve.
 * Someone already in it, invited or organizing opens the event instead.
 */
export default function JoinPreview({
  preview,
  title = 'Event',
  lead,
  missing,
  request,
  requesting,
}: {
  preview: UseQueryResult<EventDetail>;
  title?: string;
  /** A line above the request. */
  lead: string;
  /** What to say when nothing was found. */
  missing: string;
  request: () => Promise<unknown>;
  requesting: boolean;
}) {
  const navigation = useNavigation<any>();
  const { colors } = useTheme();
  const cancel = useCancelRequest();
  const { data: event, isLoading, error } = preview;
  const fail = (what: string) => (err: unknown) => showAlert(what, apiMessage(err, 'Please try again.'));

  const theme = event ? eventTheme(event.primary_color, event.secondary_color) : null;
  const inside = event && event.my_role !== 'visitor';
  const closed = event && !['published', 'ongoing'].includes(event.status);
  const back = () => (navigation.canGoBack() ? navigation.goBack() : navigation.navigate('Events'));

  return (
    <ScreenLayout withPadding>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={back}
          style={[styles.back, { backgroundColor: colors.surface, borderColor: colors.border }]}
          accessibilityRole="button"
          accessibilityLabel="Back"
        >
          <ChevronLeft size={22} color={colors.text} strokeWidth={2.6} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: colors.text }]} accessibilityRole="header">
          {title}
        </Text>
      </View>
      <ScrollView contentContainerStyle={styles.main}>
        {isLoading ? (
          <ActivityIndicator color={colors.primary} />
        ) : error || !event || !theme ? (
          <Text style={[styles.problem, { color: colors.textSecondary }]}>{apiMessage(error, missing)}</Text>
        ) : (
          <>
            <EventCard event={event} large count={event.participant_count} />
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
                <Text style={[styles.lead, { color: colors.textSecondary }]}>{lead}</Text>
                <JoinRequestButton
                  theme={theme}
                  request={event.my_request}
                  busy={requesting || cancel.isPending}
                  onRequest={() => request().catch(fail('Could not send your request'))}
                  onCancel={() => cancel.mutate(event.id, { onError: fail('Could not cancel') })}
                  explain
                />
              </>
            )}
          </>
        )}
      </ScrollView>
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 14, paddingBottom: 6 },
  back: { width: 42, height: 42, borderRadius: 999, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  title: { ...font('extrabold', 26, 32), letterSpacing: -0.5, flex: 1 },
  main: { flexGrow: 1, gap: 16, paddingVertical: 18 },
  lead: { ...font('semibold', 14, 20), textAlign: 'center' },
  problem: { ...font('medium', 15, 22), textAlign: 'center', marginTop: 24 },
  open: { height: 54, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  openText: { ...font('extrabold', 16) },
});
