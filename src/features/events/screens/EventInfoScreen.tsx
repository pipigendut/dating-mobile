import React from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { CalendarClock, MapPin, Users } from 'lucide-react-native';

import EventRanking from '../components/EventRanking';
import { useEventContext } from '../EventThemeContext';
import { formatEventRange, STATUS_LABEL } from '../format';

/** What the event is: description, when, where, who runs it, how full it is. */
export default function EventInfoScreen() {
  const { event, theme } = useEventContext();
  const row = (icon: React.ReactNode, text: string) => (
    <View style={styles.row}>
      {icon}
      <Text style={[styles.rowText, { color: theme.text }]}>{text}</Text>
    </View>
  );
  return (
    <ScrollView style={{ backgroundColor: theme.background }} contentContainerStyle={styles.content}>
      <EventRanking />
      {event.cover_url ? <Image source={{ uri: event.cover_url }} style={styles.cover} /> : null}
      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Text style={[styles.status, { backgroundColor: theme.primary, color: theme.onPrimary }]}>
          {STATUS_LABEL[event.status]}
        </Text>
        {row(<CalendarClock size={18} color={theme.text} />, formatEventRange(event.starts_at, event.ends_at))}
        {!!event.location && row(<MapPin size={18} color={theme.text} />, event.location)}
        {event.my_role === 'organizer' &&
          row(<Users size={18} color={theme.text} />, `${event.participant_count} of ${event.quota} places taken`)}
      </View>
      {!!event.description && (
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text style={[styles.heading, { color: theme.textSecondary }]}>ABOUT</Text>
          <Text style={[styles.body, { color: theme.text }]}>{event.description}</Text>
        </View>
      )}
      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Text style={[styles.heading, { color: theme.textSecondary }]}>ORGANIZED BY</Text>
        <Text style={[styles.body, { color: theme.text }]}>{event.organizers.map((o) => o.name).join(', ') || '—'}</Text>
      </View>
      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Text style={[styles.heading, { color: theme.textSecondary }]}>HOW IT WORKS</Text>
        <Text style={[styles.body, { color: theme.text }]}>
          While the event is on, like the people you would like to meet and leave comments on their profiles. When two
          of you like each other, it is a match and you can chat here. When the event ends, the ranking of likes is
          shown and everything becomes read-only.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingBottom: 120, gap: 12 },
  cover: { width: '100%', height: 180, borderRadius: 16 },
  card: { borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, padding: 16, gap: 10 },
  status: { alignSelf: 'flex-start', fontSize: 12, fontWeight: '700', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 3, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  rowText: { fontSize: 15, flex: 1 },
  heading: { fontSize: 12, fontWeight: '700', letterSpacing: 0.5 },
  body: { fontSize: 15, lineHeight: 22 },
});
