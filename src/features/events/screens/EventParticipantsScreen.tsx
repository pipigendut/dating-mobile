import React from 'react';
import { ActivityIndicator, FlatList, Image, RefreshControl, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { BadgeCheck, Heart } from 'lucide-react-native';

import { EventParticipant, useEventParticipants } from '../../../services/api/event';
import { useEventContext } from '../EventThemeContext';

/** Everyone taking part (not you, not the organizers), as a grid of photos. */
export default function EventParticipantsScreen() {
  const { event, theme } = useEventContext();
  const navigation = useNavigation<any>();
  const { width } = useWindowDimensions();
  const { items, total, isLoading, refetch, isRefetching, hasNextPage, fetchNextPage, isFetchingNextPage } =
    useEventParticipants(event.id);
  const size = (width - 16 * 2 - 12) / 2;

  const renderItem = ({ item }: { item: EventParticipant }) => (
    <TouchableOpacity
      style={[styles.card, { width: size, backgroundColor: theme.surface, borderColor: theme.border }]}
      onPress={() => navigation.navigate('EventProfile', { entityId: item.entity_id })}
      accessibilityLabel={`${item.name}, ${item.age}`}
    >
      {item.photo_url ? (
        <Image source={{ uri: item.photo_url }} style={{ width: size, height: size * 1.25 }} />
      ) : (
        <View style={{ width: size, height: size * 1.25, backgroundColor: theme.primary, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: theme.onPrimary, fontSize: 40, fontWeight: '800' }}>{item.name[0]}</Text>
        </View>
      )}
      {item.liked_by_me && (
        <View style={[styles.liked, { backgroundColor: theme.primary }]}>
          <Heart size={14} color={theme.onPrimary} fill={theme.onPrimary} />
        </View>
      )}
      <View style={styles.caption}>
        <Text style={[styles.name, { color: theme.text }]} numberOfLines={1}>
          {item.name}
          {item.age ? `, ${item.age}` : ''}
        </Text>
        {item.is_verified && <BadgeCheck size={14} color={theme.primary} />}
      </View>
    </TouchableOpacity>
  );

  if (isLoading) return <ActivityIndicator style={[styles.fill, { backgroundColor: theme.background }]} color={theme.primary} />;

  return (
    <FlatList
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={styles.list}
      data={items}
      onEndReached={() => hasNextPage && !isFetchingNextPage && fetchNextPage()}
      onEndReachedThreshold={0.5}
      ListFooterComponent={isFetchingNextPage ? <ActivityIndicator color={theme.primary} style={{ marginTop: 12 }} /> : null}
      keyExtractor={(p) => p.entity_id}
      numColumns={2}
      columnWrapperStyle={{ gap: 12 }}
      renderItem={renderItem}
      refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={theme.text} />}
      ListHeaderComponent={
        <Text style={[styles.count, { color: theme.textSecondary }]}>
          {total} {total === 1 ? 'person' : 'people'} taking part
          {event.status === 'published' ? ' · likes open when the event starts' : ''}
        </Text>
      }
      ListEmptyComponent={
        <Text style={[styles.empty, { color: theme.textSecondary }]}>Nobody else has joined yet.</Text>
      }
    />
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  list: { padding: 16, paddingBottom: 120, gap: 12 },
  count: { fontSize: 13, marginBottom: 4 },
  card: { borderRadius: 16, overflow: 'hidden', borderWidth: StyleSheet.hairlineWidth },
  liked: { position: 'absolute', top: 8, right: 8, width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  caption: { flexDirection: 'row', alignItems: 'center', gap: 4, padding: 10 },
  name: { fontSize: 15, fontWeight: '700', flexShrink: 1 },
  empty: { textAlign: 'center', marginTop: 40 },
});
