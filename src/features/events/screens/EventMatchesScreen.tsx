import React from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { RefreshControl } from '../../../shared/components/RefreshControl';
import { useNavigation } from '@react-navigation/native';
import { Heart, Lock } from 'lucide-react-native';

import { font } from '../../../shared/theme/theme';
import { EventMatch, useEventMatches } from '../../../services/api/event';
import { useEventTabBarSpace } from '../components/EventTabBar';
import PersonAvatar from '../components/PersonAvatar';
import { useEventContext } from '../EventThemeContext';

function openChat(navigation: any, m: EventMatch) {
  if (m.conversation_id) {
    navigation.navigate('EventChat', { conversationId: m.conversation_id, name: m.person.name, photo: m.person.photo_url, verified: m.person.is_verified });
  } else {
    navigation.navigate('EventProfile', { entityId: m.person.entity_id });
  }
}

/**
 * Matches (people you liked who liked you back) or, with `chats`, the chats
 * with them, most recent first.
 */
export function eventMatchList(chats: boolean) {
  return function EventMatchList() {
    const { event, theme } = useEventContext();
    const navigation = useNavigation<any>();
    const bottom = useEventTabBarSpace();
    const { data, isLoading, refetch, isRefetching } = useEventMatches(event.id);
    const rows = chats ? (data ?? []).filter((m) => m.conversation_id) : data ?? [];

    if (isLoading) return <ActivityIndicator style={[styles.fill, { backgroundColor: theme.background }]} color={theme.primaryText} />;

    return (
      <FlatList
        style={{ backgroundColor: theme.background }}
        contentContainerStyle={[styles.list, { paddingBottom: bottom + 12 }]}
        data={rows}
        keyExtractor={(m) => m.match_id}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={theme.text} />}
        ListHeaderComponent={
          !chats && event.status === 'ended' ? (
            <View style={[styles.note, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Lock size={16} color={theme.textSecondary} strokeWidth={2.2} />
              <Text style={[styles.noteText, { color: theme.textSecondary }]}>The event is over: chats are read-only.</Text>
            </View>
          ) : null
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <View style={[styles.emptyIcon, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Heart size={28} color={theme.text} />
            </View>
            <Text style={[styles.emptyTitle, { color: theme.text }]}>{chats ? 'No chats yet' : 'No matches yet'}</Text>
            <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
              When someone you liked likes you back, you can chat here.
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[styles.row, { borderBottomColor: theme.border }]}
            onPress={() => openChat(navigation, item)}
            accessibilityRole="button"
            accessibilityLabel={chats ? `Chat with ${item.person.name}` : item.person.name}
          >
            <PersonAvatar name={item.person.name} uri={item.person.photo_url} size={52} />
            <View style={styles.rowText}>
              <Text style={[styles.name, { color: theme.text }]} numberOfLines={1}>
                {item.person.name}
              </Text>
              <Text style={[styles.preview, { color: theme.textSecondary }]} numberOfLines={1}>
                {item.last_message || (chats ? 'Say hi!' : `Matched ${new Date(item.matched_at).toLocaleDateString()}`)}
              </Text>
            </View>
          </TouchableOpacity>
        )}
      />
    );
  };
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  list: { paddingHorizontal: 16, paddingTop: 8, flexGrow: 1 },
  note: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 52,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 22,
    borderWidth: 1,
    marginTop: 8,
    marginBottom: 4,
  },
  noteText: { ...font('semibold', 14, 19), flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 76, paddingVertical: 12, borderBottomWidth: 1 },
  rowText: { flex: 1, gap: 2 },
  name: { ...font('extrabold', 16) },
  preview: { ...font('medium', 14, 19) },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, marginTop: 60 },
  emptyIcon: { width: 64, height: 64, borderRadius: 999, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { ...font('extrabold', 18, 24), marginTop: 14 },
  emptyText: { ...font('medium', 14, 20), textAlign: 'center', marginTop: 6 },
});
