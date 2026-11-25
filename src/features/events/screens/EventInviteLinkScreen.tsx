import React from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';

import { ScreenLayout } from '../../../shared/components/layout/ScreenLayout';
import { useTheme } from '../../../shared/hooks/useTheme';
import { apiMessage, useAcceptInviteLink, useInviteLinkPreview } from '../../../services/api/event';
import EventCard from '../components/EventCard';
import { textOn } from '../theme';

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

  return (
    <ScreenLayout withPadding>
      <Text style={[styles.title, { color: colors.text }]}>Event invitation</Text>
      {isLoading ? (
        <ActivityIndicator style={styles.center} color={colors.primary} />
      ) : (
        <View>
          {data && <EventCard event={data.event} />}
          {problem ? (
            <Text style={[styles.problem, { color: colors.textSecondary }]}>{problem}</Text>
          ) : (
            data && (
              <TouchableOpacity
                style={[styles.join, { backgroundColor: data.event.primary_color }]}
                onPress={join}
                disabled={accept.isPending}
              >
                {accept.isPending ? (
                  <ActivityIndicator color={textOn(data.event.primary_color)} />
                ) : (
                  <Text style={[styles.joinText, { color: textOn(data.event.primary_color) }]}>Join the event</Text>
                )}
              </TouchableOpacity>
            )
          )}
          <TouchableOpacity onPress={() => navigation.navigate('Main')} style={styles.later}>
            <Text style={{ color: colors.textSecondary, fontWeight: '600' }}>Not now</Text>
          </TouchableOpacity>
        </View>
      )}
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 26, fontWeight: '800', marginVertical: 16 },
  center: { marginTop: 40 },
  problem: { fontSize: 15, textAlign: 'center', marginVertical: 16 },
  join: { height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', marginTop: 8 },
  joinText: { fontSize: 16, fontWeight: '700' },
  later: { alignItems: 'center', padding: 16 },
});
