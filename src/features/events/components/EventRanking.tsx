import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Trophy } from 'lucide-react-native';

import { EventResult, useEventResults } from '../../../services/api/event';
import { useEventContext } from '../EventThemeContext';
import PersonAvatar from './PersonAvatar';

/** The frozen ranking of an ended event (the top 10 and your place, for a participant). */
export default function EventRanking() {
  const { event, theme } = useEventContext();
  const { data, isLoading } = useEventResults(event.id, event.status === 'ended');
  if (event.status !== 'ended') return null;

  const row = (r: EventResult, mine = false) => (
    <View key={`${r.rank}-${mine}`} style={[styles.row, { borderBottomColor: theme.border }, mine && { backgroundColor: theme.primary, borderRadius: 12 }]}>
      <Text style={[styles.rank, { color: mine ? theme.onPrimary : theme.text }]}>#{r.rank}</Text>
      <PersonAvatar name={r.person.name} uri={r.person.photo_url} size={34} />
      <Text style={[styles.name, { color: mine ? theme.onPrimary : theme.text }]} numberOfLines={1}>
        {mine ? 'You' : r.person.name}
      </Text>
      <Text style={{ color: mine ? theme.onPrimary : theme.textSecondary }}>
        {r.likes} {r.likes === 1 ? 'like' : 'likes'}
      </Text>
    </View>
  );

  return (
    <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <View style={styles.title}>
        <Trophy size={18} color={theme.primary} />
        <Text style={[styles.heading, { color: theme.textSecondary }]}>RANKING</Text>
      </View>
      {isLoading ? (
        <ActivityIndicator color={theme.primary} />
      ) : !data?.items.length ? (
        <Text style={{ color: theme.textSecondary }}>Nobody was ranked.</Text>
      ) : (
        <>
          {data.mine && row(data.mine, true)}
          {data.items.map((r) => row(r))}
          {data.mine && data.total > data.items.length && (
            <Text style={{ color: theme.textSecondary, fontSize: 12 }}>Top {data.items.length} of {data.total}.</Text>
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, padding: 16, gap: 6 },
  title: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  heading: { fontSize: 12, fontWeight: '700', letterSpacing: 0.5 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, paddingHorizontal: 6, borderBottomWidth: StyleSheet.hairlineWidth },
  rank: { width: 36, fontWeight: '800' },
  name: { flex: 1, fontSize: 15, fontWeight: '600' },
});
