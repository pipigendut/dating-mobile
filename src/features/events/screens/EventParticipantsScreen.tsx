import React from 'react';
import { ActivityIndicator, FlatList, Image, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { RefreshControl } from '../../../shared/components/RefreshControl';
import { useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { BadgeCheck, Heart } from 'lucide-react-native';

import { font, glass, VERIFIED_BLUE } from '../../../shared/theme/theme';
import { EventParticipant, useEventParticipants } from '../../../services/api/event';
import { useEventTabBarSpace } from '../components/EventTabBar';
import { useEventContext } from '../EventThemeContext';

const GUTTER = 10;
const SHADE = ['rgba(0,0,0,0)', 'rgba(0,0,0,0.4)', 'rgba(0,0,0,0.88)'] as const;

/** Everyone taking part (not you, not the organizers), as a grid of photos. */
export default function EventParticipantsScreen() {
  const { event, theme } = useEventContext();
  const navigation = useNavigation<any>();
  const { width } = useWindowDimensions();
  const bottom = useEventTabBarSpace();
  const { items, total, isLoading, refetch, isRefetching, hasNextPage, fetchNextPage, isFetchingNextPage } =
    useEventParticipants(event.id);
  const size = (width - GUTTER * 3) / 2;

  const renderItem = ({ item }: { item: EventParticipant }) => (
    <TouchableOpacity
      style={[styles.tile, { width: size, height: size * 1.25, backgroundColor: theme.primary }]}
      onPress={() => navigation.navigate('EventProfile', { entityId: item.entity_id })}
      accessibilityRole="button"
      accessibilityLabel={`${item.name}${item.age ? `, ${item.age}` : ''}${item.is_verified ? ', verified' : ''}${item.liked_by_me ? ', you liked them' : ''}`}
    >
      {item.photo_url ? (
        <Image source={{ uri: item.photo_url }} style={StyleSheet.absoluteFill} />
      ) : (
        <View style={styles.initialWrap}>
          <Text style={[styles.initial, { color: theme.onPrimary }]}>{item.name[0]}</Text>
        </View>
      )}
      <LinearGradient colors={SHADE} locations={[0, 0.32, 1]} style={styles.shade} pointerEvents="none" />
      {item.liked_by_me && (
        <View style={[styles.liked, { backgroundColor: theme.primary }]}>
          <Heart size={16} color={theme.onPrimary} fill={theme.onPrimary} />
        </View>
      )}
      <View style={styles.caption} pointerEvents="none">
        <Text style={styles.name} numberOfLines={1}>
          {item.name}
          {item.age ? `, ${item.age}` : ''}
        </Text>
        {item.is_verified && <BadgeCheck size={16} color={glass.content} fill={VERIFIED_BLUE} />}
      </View>
    </TouchableOpacity>
  );

  if (isLoading) return <ActivityIndicator style={[styles.fill, { backgroundColor: theme.background }]} color={theme.primaryText} />;

  return (
    <FlatList
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={[styles.list, { paddingBottom: bottom + 12 }]}
      data={items}
      onEndReached={() => hasNextPage && !isFetchingNextPage && fetchNextPage()}
      onEndReachedThreshold={0.5}
      ListFooterComponent={isFetchingNextPage ? <ActivityIndicator color={theme.primaryText} style={{ marginTop: 12 }} /> : null}
      keyExtractor={(p) => p.entity_id}
      numColumns={2}
      columnWrapperStyle={{ gap: GUTTER }}
      renderItem={renderItem}
      refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={theme.text} />}
      ListHeaderComponent={
        <View style={styles.header}>
          <Text style={[styles.title, { color: theme.text }]} accessibilityRole="header">
            {total} {total === 1 ? 'person' : 'people'} taking part
          </Text>
          {event.status === 'published' && (
            <Text style={[styles.note, { color: theme.textSecondary }]}>Likes open when the event starts</Text>
          )}
        </View>
      }
      ListEmptyComponent={<Text style={[styles.empty, { color: theme.textSecondary }]}>Nobody else has joined yet.</Text>}
    />
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  list: { paddingHorizontal: GUTTER, gap: GUTTER },
  header: { paddingTop: 18, paddingBottom: 2, paddingHorizontal: 6, gap: 4 },
  title: { ...font('extrabold', 24, 30), letterSpacing: -0.5 },
  note: { ...font('semibold', 14, 20) },
  tile: { borderRadius: 22, overflow: 'hidden' },
  initialWrap: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  initial: { ...font('extrabold', 40) },
  liked: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 32,
    height: 32,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  shade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '45%' },
  caption: { position: 'absolute', left: 12, right: 12, bottom: 12, flexDirection: 'row', alignItems: 'center', gap: 6 },
  name: { ...font('extrabold', 16), color: glass.content, flexShrink: 1 },
  empty: { ...font('medium', 15), textAlign: 'center', marginTop: 40 },
});
