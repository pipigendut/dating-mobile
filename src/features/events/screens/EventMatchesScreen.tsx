import React from 'react';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Heart } from 'lucide-react-native';

import { EventMatch, useEventMatches } from '../../../services/api/event';
import PersonAvatar from '../components/PersonAvatar';
import { useEventContext } from '../EventThemeContext';

function openChat(navigation: any, m: EventMatch) {
  if (m.conversation_id) {
    navigation.navigate('EventChat', { conversationId: m.conversation_id, name: m.person.name, photo: m.person.photo_url });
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
    const { data, isLoading, refetch, isRefetching } = useEventMatches(event.id);
    const rows = chats ? (data ?? []).filter((m) => m.conversation_id) : data ?? [];

    if (isLoading) return <ActivityIndicator style={[styles.fill, { backgroundColor: theme.background }]} color={theme.primary} />;

    return (
      <FlatList
        style={{ backgroundColor: theme.background }}
        contentContainerStyle={styles.list}
        data={rows}
        keyExtractor={(m) => m.match_id}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={theme.text} />}
        ListHeaderComponent={
          !chats && event.status === 'ended' ? (
            <Text style={[styles.note, { color: theme.textSecondary }]}>The event is over: chats are read-only.</Text>
          ) : null
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Heart size={40} color={theme.textSecondary} />
            <Text style={[styles.emptyTitle, { color: theme.text }]}>{chats ? 'No chats yet' : 'No matches yet'}</Text>
            <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
              When someone you liked likes you back, you can chat here.
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <TouchableOpacity style={[styles.row, { borderBottomColor: theme.border }]} onPress={() => openChat(navigation, item)}>
            <PersonAvatar name={item.person.name} uri={item.person.photo_url} size={52} />
            <View style={styles.rowText}>
              <Text style={[styles.name, { color: theme.text }]}>{item.person.name}</Text>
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
  list: { paddingHorizontal: 16, paddingBottom: 120, flexGrow: 1 },
  note: { fontSize: 13, paddingVertical: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  rowText: { flex: 1 },
  name: { fontSize: 16, fontWeight: '700' },
  preview: { fontSize: 14, marginTop: 2 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, marginTop: 60 },
  emptyTitle: { fontSize: 17, fontWeight: '700', marginTop: 12 },
  emptyText: { fontSize: 14, textAlign: 'center', marginTop: 6 },
});
