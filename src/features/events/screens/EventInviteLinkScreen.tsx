import React from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { CalendarHeart } from 'lucide-react-native';

import { ScreenLayout } from '../../../shared/components/layout/ScreenLayout';
import { useTheme } from '../../../shared/hooks/useTheme';
import { font } from '../../../shared/theme/theme';
import { apiMessage, useAcceptInviteLink, useInviteLinkPreview } from '../../../services/api/event';
import EventCard from '../components/EventCard';
import { eventTheme } from '../theme';

/** An invite link (swipee://event-invite/<token>): the event, then Join. */
export default function EventInviteLinkScreen() {
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  const { colors } = useTheme();
  const token: string = route.params?.token ?? '';
  const { data, isLoading, error } = useInviteLinkPreview(token);
  const accept = useAcceptInviteLink();

  const join = () =>
    accept.mutate(token, {
      onSuccess: ({ event_id }) => navigation.replace('EventMode', { eventId: event_id }),
    });

  const problem = error
    ? apiMessage(error, 'This invitation link is not valid.')
    : accept.error
      ? apiMessage(accept.error, 'Could not join. Please try again.')
      : data && !data.usable
        ? 'This invitation link was already used, has expired, or was withdrawn. Ask the organizer for a new one.'
        : null;

  const theme = data ? eventTheme(data.event.primary_color, data.event.secondary_color) : null;

  return (
    <ScreenLayout withPadding>
      <View style={styles.main}>
        <View style={styles.intro}>
          <View style={[styles.icon, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <CalendarHeart size={28} color={colors.text} strokeWidth={2} />
          </View>
          <Text style={[styles.title, { color: colors.text }]} accessibilityRole="header">
            Event invitation
          </Text>
        </View>
        {isLoading ? (
          <ActivityIndicator color={colors.primary} />
        ) : (
          <>
            {data && <EventCard event={data.event} large />}
            {!!problem && <Text style={[styles.problem, { color: colors.textSecondary }]}>{problem}</Text>}
          </>
        )}
      </View>
      {!isLoading && (
        <View style={styles.actions}>
          {!problem && data && theme && (
            <TouchableOpacity
              style={[styles.button, styles.join, { backgroundColor: theme.primary, shadowColor: theme.primary }]}
              onPress={join}
              disabled={accept.isPending}
              accessibilityRole="button"
              accessibilityState={{ busy: accept.isPending }}
            >
              {accept.isPending ? (
                <ActivityIndicator color={theme.onPrimary} />
              ) : (
                <Text style={[styles.joinText, { color: theme.onPrimary }]}>Join the event</Text>
              )}
            </TouchableOpacity>
          )}
          <TouchableOpacity onPress={() => navigation.navigate('Main')} style={styles.button} accessibilityRole="button">
            <Text style={[styles.laterText, { color: colors.textSecondary }]}>Not now</Text>
          </TouchableOpacity>
        </View>
      )}
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  main: { flex: 1, justifyContent: 'center', gap: 22 },
  intro: { alignItems: 'center', gap: 14 },
  icon: { width: 64, height: 64, borderRadius: 999, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  title: { ...font('extrabold', 28, 34), letterSpacing: -0.5, textAlign: 'center' },
  problem: { ...font('medium', 15, 22), textAlign: 'center' },
  actions: { gap: 6, paddingBottom: 28 },
  button: { height: 48, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  join: {
    height: 54,
    shadowOpacity: 0.3,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  joinText: { ...font('extrabold', 16) },
  laterText: { ...font('bold', 15) },
});
