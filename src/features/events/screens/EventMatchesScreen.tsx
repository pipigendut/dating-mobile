import React from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { RefreshControl } from '../../../shared/components/RefreshControl';
import { useNavigation } from '@react-navigation/native';
import { Heart, Lock, MessageCircle } from 'lucide-react-native';

import { font } from '../../../shared/theme/theme';
import { EventChat, EventMatch, EventPersonCard, useEventChats, useEventMatches } from '../../../services/api/event';
import { useEventTabBarSpace } from '../components/EventTabBar';
import PersonAvatar from '../components/PersonAvatar';
import { useEventContext } from '../EventThemeContext';

function openChat(navigation: any, conversationId: string | undefined, person: EventPersonCard) {
  if (conversationId) {
    navigation.navigate('EventChat', { conversationId, name: person.name, photo: person.photo_url, verified: person.is_verified });
  } else {
    navigation.navigate('EventProfile', { entityId: person.entity_id });
  }
}

/** A line above a list, with a lock or a heart. */
function Note({ text, icon: Icon = Lock }: { text: string; icon?: typeof Lock }) {
  const { theme } = useEventContext();
  return (
    <View style={[styles.note, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <Icon size={16} color={theme.textSecondary} strokeWidth={2.2} />
      <Text style={[styles.noteText, { color: theme.textSecondary }]}>{text}</Text>
    </View>
  );
}

function Empty({ title, text, icon: Icon }: { title: string; text: string; icon: typeof Lock }) {
  const { theme } = useEventContext();
  return (
    <View style={styles.empty}>
      <View style={[styles.emptyIcon, { backgroundColor: theme.primarySoft }]}>
        <Icon size={30} color={theme.primaryText} strokeWidth={2} />
      </View>
      <Text style={[styles.emptyTitle, { color: theme.text }]}>{title}</Text>
      <Text style={[styles.emptyText, { color: theme.textSecondary }]}>{text}</Text>
    </View>
  );
}

function Row({ person, line, onPress, label, chat }: { person: EventPersonCard; line: string; onPress: () => void; label: string; chat?: boolean }) {
  const { theme } = useEventContext();
  return (
    <TouchableOpacity style={[styles.row, { borderBottomColor: theme.border }]} onPress={onPress} accessibilityRole="button" accessibilityLabel={label}>
      <PersonAvatar name={person.name} uri={person.photo_url} size={52} />
      <View style={styles.rowText}>
        <Text style={[styles.name, { color: theme.text }]} numberOfLines={1}>
          {person.age ? `${person.name}, ${person.age}` : person.name}
        </Text>
        <Text style={[styles.preview, { color: theme.textSecondary }]} numberOfLines={1}>
          {line}
        </Text>
      </View>
      {chat && (
        <View style={[styles.chatPill, { backgroundColor: theme.primary }]}>
          <Text style={[styles.chatPillText, { color: theme.onPrimary }]}>Chat</Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

/**
 * Matches: a surprise while the event runs (nobody sees them), then the
 * people you matched with, whose chats stay open.
 */
export function EventMatchesTab() {
  const { event, theme } = useEventContext();
  const navigation = useNavigation<any>();
  const bottom = useEventTabBarSpace();
  const ended = event.status === 'ended';
  const { data, isLoading, refetch, isRefetching } = useEventMatches(event.id, ended);

  if (!ended) {
    return (
      <View style={[styles.fill, { backgroundColor: theme.background, paddingBottom: bottom }]}>
        <Empty
          icon={Lock}
          title="Matches are a surprise"
          text={
            event.status === 'ongoing'
              ? "They're revealed when the event ends. Keep liking the people you'd like to meet."
              : "Once the event starts, like the people you'd like to meet. Matches are revealed when it ends."
          }
        />
      </View>
    );
  }
  if (isLoading) return <ActivityIndicator style={[styles.fill, { backgroundColor: theme.background }]} color={theme.primaryText} />;

  const rows = data ?? [];
  return (
    <FlatList
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={[styles.list, { paddingBottom: bottom + 12 }]}
      data={rows}
      keyExtractor={(m) => m.match_id}
      refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={theme.text} />}
      ListHeaderComponent={
        rows.length ? (
          <>
            <Text style={[styles.title, { color: theme.text }]} accessibilityRole="header">
              Your matches ({rows.length})
            </Text>
            <Note icon={Heart} text="Chats with your matches stay open. Other chats from the event are read-only now." />
          </>
        ) : null
      }
      ListEmptyComponent={<Empty icon={Heart} title="No matches this time" text="Nobody you liked liked you back at this event." />}
      renderItem={({ item }: { item: EventMatch }) => (
        <Row
          person={item.person}
          line={item.last_message || 'Say hi: your chat is open'}
          onPress={() => openChat(navigation, item.conversation_id, item.person)}
          label={`Chat with ${item.person.name}`}
          chat
        />
      )}
    />
  );
}

/**
 * Chats with anyone at the event, most recent first: no match needed while
 * it runs. After it ends, only the chats with matches stay open.
 */
export function EventChatsTab() {
  const { event, theme } = useEventContext();
  const navigation = useNavigation<any>();
  const bottom = useEventTabBarSpace();
  const { data, isLoading, refetch, isRefetching } = useEventChats(event.id);

  if (isLoading) return <ActivityIndicator style={[styles.fill, { backgroundColor: theme.background }]} color={theme.primaryText} />;

  const ended = event.status === 'ended';
  return (
    <FlatList
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={[styles.list, { paddingBottom: bottom + 12 }]}
      data={data ?? []}
      keyExtractor={(c) => c.conversation_id}
      refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={theme.text} />}
      ListHeaderComponent={
        data?.length ? (
          <Note
            icon={ended ? Lock : MessageCircle}
            text={
              ended
                ? 'The event is over: only chats with your matches stay open.'
                : 'Message anyone taking part. Chats close when the event ends, except with your matches.'
            }
          />
        ) : null
      }
      ListEmptyComponent={
        <Empty
          icon={MessageCircle}
          title="No chats yet"
          text={
            ended
              ? 'You did not chat with anyone at this event.'
              : 'Open someone’s profile and tap Message to say hi. No match needed.'
          }
        />
      }
      renderItem={({ item }: { item: EventChat }) => (
        <Row
          person={item.person}
          line={item.last_message || (item.open ? 'Say hi!' : 'No messages')}
          onPress={() => openChat(navigation, item.conversation_id, item.person)}
          label={`Chat with ${item.person.name}${item.open ? '' : ', read-only'}`}
        />
      )}
    />
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  list: { paddingHorizontal: 16, paddingTop: 8, flexGrow: 1 },
  title: { ...font('extrabold', 24, 30), letterSpacing: -0.5, paddingTop: 10 },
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
  chatPill: { height: 30, paddingHorizontal: 14, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  chatPillText: { ...font('extrabold', 13) },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, marginTop: 60 },
  emptyIcon: { width: 72, height: 72, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { ...font('extrabold', 20, 26), marginTop: 14, textAlign: 'center' },
  emptyText: { ...font('medium', 15, 22), textAlign: 'center', marginTop: 6 },
});
