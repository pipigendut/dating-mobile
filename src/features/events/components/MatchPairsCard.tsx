import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Heart, Search, X } from 'lucide-react-native';

import { font } from '../../../shared/theme/theme';
import { EventMatchPair, EventPersonCard, useMatchPairs } from '../../../services/api/event';
import { useEventContext } from '../EventThemeContext';
import PersonAvatar from './PersonAvatar';

function timeOf(iso: string): string {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/**
 * Every match in the event, for its organizers: totals, a name search, and
 * the pairs, newest first. Participants only find out when the event ends.
 */
export default function MatchPairsCard() {
  const { event, theme } = useEventContext();
  const navigation = useNavigation<any>();
  const [search, setSearch] = useState('');
  // The search is sent once typing pauses.
  const [q, setQ] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => setQ(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);
  const { data, isLoading, hasNextPage, fetchNextPage, isFetchingNextPage } = useMatchPairs(event.id, q);
  const first = data?.pages[0];
  const pairs = data?.pages.flatMap((p) => p.items) ?? [];

  const person = (p: EventPersonCard, end = false) => (
    <TouchableOpacity
      style={[styles.person, end && styles.personEnd]}
      onPress={() => navigation.navigate('EventProfile', { entityId: p.entity_id })}
      accessibilityRole="button"
      accessibilityLabel={`${p.name}'s profile`}
    >
      {!end && <PersonAvatar name={p.name} uri={p.photo_url} size={30} />}
      <Text style={[styles.name, { color: theme.text }]} numberOfLines={1}>
        {p.name}
      </Text>
      {end && <PersonAvatar name={p.name} uri={p.photo_url} size={30} />}
    </TouchableOpacity>
  );
  const stat = (value: number | undefined, label: string) => (
    <View style={[styles.stat, { backgroundColor: theme.background }]}>
      <Text style={[styles.statValue, { color: theme.text }]}>{value ?? '–'}</Text>
      <Text style={[styles.statLabel, { color: theme.textSecondary }]}>{label}</Text>
    </View>
  );

  return (
    <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <Text style={[styles.label, { color: theme.textSecondary }]} accessibilityRole="header">
        Matches
      </Text>
      <View style={styles.stats}>
        {stat(first?.matches, first?.matches === 1 ? 'match' : 'matches')}
        {stat(first?.with_match, `of ${first?.participants ?? '–'} have one`)}
      </View>
      <View style={[styles.search, { backgroundColor: theme.background, borderColor: theme.border }]}>
        <Search size={16} color={theme.textSecondary} strokeWidth={2.4} />
        <TextInput
          style={[styles.searchInput, { color: theme.text }]}
          value={search}
          onChangeText={setSearch}
          placeholder="Search a name"
          placeholderTextColor={theme.textSecondary}
          autoCorrect={false}
          accessibilityLabel="Search matches by name"
        />
        {!!search && (
          <TouchableOpacity onPress={() => setSearch('')} hitSlop={8} accessibilityRole="button" accessibilityLabel="Clear search">
            <X size={16} color={theme.textSecondary} strokeWidth={2.4} />
          </TouchableOpacity>
        )}
      </View>

      {isLoading ? (
        <ActivityIndicator color={theme.text} style={styles.loading} />
      ) : !pairs.length ? (
        <Text style={[styles.note, styles.empty, { color: theme.textSecondary }]}>
          {q ? 'No match with that name.' : 'No matches yet.'}
        </Text>
      ) : (
        <View>
          {pairs.map((m: EventMatchPair, i) => (
            <View key={m.match_id} style={[styles.pair, i > 0 && { borderTopWidth: 1, borderTopColor: theme.border }]}>
              {person(m.a)}
              <Heart size={16} color={theme.primaryText} fill={theme.primaryText} accessibilityLabel="matched with" />
              {person(m.b, true)}
              <Text style={[styles.time, { color: theme.textSecondary }]}>{timeOf(m.matched_at)}</Text>
            </View>
          ))}
          {hasNextPage && (
            <TouchableOpacity
              onPress={() => fetchNextPage()}
              disabled={isFetchingNextPage}
              style={styles.more}
              accessibilityRole="button"
            >
              {isFetchingNextPage ? (
                <ActivityIndicator color={theme.text} />
              ) : (
                <Text style={[styles.moreText, { color: theme.text }]}>Show more</Text>
              )}
            </TouchableOpacity>
          )}
        </View>
      )}
      <Text style={[styles.note, { color: theme.textSecondary }]}>
        Only organizers see this. Participants find out when the event ends.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 22, borderWidth: 1, padding: 16, gap: 12 },
  label: { ...font('bold', 12), letterSpacing: 1, textTransform: 'uppercase' },
  stats: { flexDirection: 'row', gap: 8 },
  stat: { flex: 1, padding: 12, borderRadius: 16, gap: 2 },
  statValue: { ...font('extrabold', 22, 28) },
  statLabel: { ...font('bold', 12) },
  search: { height: 44, borderRadius: 999, borderWidth: 1, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 8 },
  searchInput: { ...font('semibold', 14), flex: 1, minWidth: 0, height: '100%', padding: 0 },
  loading: { paddingVertical: 16 },
  pair: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 52 },
  person: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 8 },
  personEnd: { justifyContent: 'flex-end' },
  name: { ...font('extrabold', 14), flexShrink: 1 },
  time: { ...font('bold', 12), width: 42, textAlign: 'right' },
  more: { height: 40, alignItems: 'center', justifyContent: 'center' },
  moreText: { ...font('extrabold', 14), textDecorationLine: 'underline' },
  note: { ...font('medium', 13, 18) },
  empty: { paddingVertical: 8, textAlign: 'center' },
});
