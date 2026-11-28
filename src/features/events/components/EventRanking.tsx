import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Trophy } from 'lucide-react-native';

import { font } from '../../../shared/theme/theme';
import { EventResult, useEventResults } from '../../../services/api/event';
import { useEventContext } from '../EventThemeContext';
import PersonAvatar from './PersonAvatar';
import { rankingRows } from '../ranking';

/**
 * The frozen ranking of an ended event: the top 10, with your own place
 * highlighted. Participants see the like counts of the first two places only.
 */
export default function EventRanking() {
  const { event, theme } = useEventContext();
  const { data, isLoading } = useEventResults(event.id, event.status === 'ended');
  if (event.status !== 'ended') return null;

  const row = (r: EventResult, mine: boolean) => {
    const fg = mine ? theme.onPrimary : theme.text;
    const likes = r.likes === null ? null : `${r.likes} ${r.likes === 1 ? 'like' : 'likes'}`;
    return (
      <View
        style={[styles.row, mine && { backgroundColor: theme.primary }]}
        accessible
        accessibilityLabel={[`Rank ${r.rank}`, mine ? 'you' : r.person.name, likes].filter(Boolean).join(', ')}
      >
        <Text style={[styles.rank, { color: fg }]}>#{r.rank}</Text>
        <View style={[styles.avatar, mine && { borderColor: theme.onPrimary }]}>
          <PersonAvatar name={r.person.name} uri={r.person.photo_url} size={40} />
        </View>
        <Text style={[styles.name, mine && styles.mineName, { color: fg }]} numberOfLines={1}>
          {mine ? 'You' : r.person.name}
        </Text>
        {likes && (
          <Text style={[styles.likes, mine && styles.mineLikes, { color: mine ? theme.onPrimary : theme.textSecondary }]}>
            {likes}
          </Text>
        )}
      </View>
    );
  };

  return (
    <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <View style={styles.title}>
        <View style={[styles.trophy, { backgroundColor: theme.primarySoft }]}>
          <Trophy size={21} color={theme.primaryText} strokeWidth={2.2} />
        </View>
        <Text style={[styles.heading, { color: theme.textSecondary }]} accessibilityRole="header">
          Ranking
        </Text>
      </View>
      {isLoading ? (
        <ActivityIndicator color={theme.primaryText} style={styles.pad} />
      ) : !data?.items.length ? (
        <Text style={[styles.muted, styles.pad, { color: theme.textSecondary }]}>Nobody was ranked.</Text>
      ) : (
        <>
          {rankingRows(data.items, data.mine).map(({ result, mine, afterGap }) => (
            <React.Fragment key={`${result.rank}-${result.person.entity_id}`}>
              {afterGap && (
                <Text style={[styles.gap, { color: theme.textSecondary }]} accessibilityElementsHidden importantForAccessibility="no">
                  ···
                </Text>
              )}
              {row(result, mine)}
            </React.Fragment>
          ))}
          {data.mine && data.total > data.items.length && (
            <Text style={[styles.small, styles.pad, { color: theme.textSecondary }]}>
              Top {data.items.length} of {data.total}.
            </Text>
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 22, borderWidth: 1, paddingTop: 16, paddingHorizontal: 8, paddingBottom: 10, gap: 2 },
  title: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 8, paddingBottom: 8 },
  trophy: { width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  heading: { ...font('bold', 12), letterSpacing: 1, textTransform: 'uppercase' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 16 },
  rank: { ...font('extrabold', 15), width: 30 },
  avatar: { borderRadius: 999, borderWidth: 2, borderColor: 'transparent', margin: -2 },
  name: { ...font('bold', 15), flex: 1 },
  mineName: { ...font('extrabold', 15) },
  likes: { ...font('semibold', 14) },
  mineLikes: { ...font('bold', 14) },
  gap: { ...font('extrabold', 16), textAlign: 'center', paddingVertical: 2 },
  muted: { ...font('medium', 14, 20) },
  small: { ...font('medium', 12, 16), paddingTop: 6 },
  pad: { paddingHorizontal: 12, paddingVertical: 6 },
});
