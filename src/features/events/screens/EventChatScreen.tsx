import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronLeft, Lock, Send } from 'lucide-react-native';

import { useWebSocket } from '../../../app/providers/WebSocketProvider';
import type { Message } from '../../../services/api/chat';
import { useChatStore } from '../../../store/useChatStore';
import { useUserStore } from '../../../store/useUserStore';
import PersonAvatar from '../components/PersonAvatar';
import { useEventContext } from '../EventThemeContext';

const EMPTY: Message[] = [];

/**
 * A chat with an event match, in the event's colors. Messages go through the
 * same socket and store as the app's chats; the server refuses new ones once
 * the event is not running (read-only then).
 */
export default function EventChatScreen() {
  const { event, theme } = useEventContext();
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const insets = useSafeAreaInsets();
  const { conversationId, name, photo } = route.params as { conversationId: string; name: string; photo?: string };
  const myId = useUserStore((s) => s.userData.id);
  const messages = useChatStore((s) => s.messages[conversationId] ?? EMPTY);
  const { fetchMessages, setActiveConversationId, isLoading } = useChatStore();
  const { sendMessage, isConnected } = useWebSocket();
  const [draft, setDraft] = useState('');
  const open = event.status === 'ongoing' && event.my_role === 'participant';

  useEffect(() => {
    fetchMessages(conversationId);
    setActiveConversationId(conversationId);
    return () => setActiveConversationId(null);
  }, [conversationId, fetchMessages, setActiveConversationId]);

  const send = () => {
    const text = draft.trim();
    if (!text || !open) return;
    sendMessage(conversationId, text);
    setDraft('');
  };

  const bubble = ({ item }: { item: Message }) => {
    const mine = item.sender_id === myId;
    const media = item.type === 'gif' ? item.content : item.media?.url;
    return (
      <View style={[styles.bubbleRow, mine ? styles.right : styles.left]}>
        <View
          style={[
            styles.bubble,
            mine ? { backgroundColor: theme.primary } : { backgroundColor: theme.surface, borderColor: theme.border, borderWidth: StyleSheet.hairlineWidth },
          ]}
        >
          {(item.type === 'image' || item.type === 'gif') && media ? (
            <Image source={{ uri: media }} style={styles.image} />
          ) : item.type === 'video' ? (
            <Text style={{ color: mine ? theme.onPrimary : theme.text, fontStyle: 'italic' }}>🎥 Video</Text>
          ) : (
            <Text style={{ color: mine ? theme.onPrimary : theme.text, fontSize: 15 }}>{item.content}</Text>
          )}
        </View>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView style={[styles.fill, { backgroundColor: theme.background }]} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={[styles.header, { borderBottomColor: theme.border }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={12} accessibilityLabel="Back">
          <ChevronLeft size={26} color={theme.text} />
        </TouchableOpacity>
        <PersonAvatar name={name} uri={photo} size={36} />
        <Text style={[styles.title, { color: theme.text }]} numberOfLines={1}>
          {name}
        </Text>
      </View>

      {isLoading && !messages.length ? (
        <ActivityIndicator style={styles.fill} color={theme.primary} />
      ) : (
        <FlatList
          inverted
          data={messages}
          keyExtractor={(m) => m.id}
          renderItem={bubble}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <Text style={[styles.empty, { color: theme.textSecondary }]}>You matched at {event.title}. Say hi!</Text>
          }
        />
      )}

      {open ? (
        <View style={[styles.composer, { backgroundColor: theme.surface, borderTopColor: theme.border, paddingBottom: Math.max(insets.bottom, 8) }]}>
          <TextInput
            style={[styles.input, { color: theme.text, borderColor: theme.border }]}
            placeholder={isConnected ? 'Message' : 'Connecting…'}
            placeholderTextColor={theme.textSecondary}
            value={draft}
            onChangeText={setDraft}
            multiline
            maxLength={2000}
          />
          <TouchableOpacity
            style={[styles.send, { backgroundColor: theme.primary, opacity: draft.trim() && isConnected ? 1 : 0.5 }]}
            disabled={!draft.trim() || !isConnected}
            onPress={send}
            accessibilityLabel="Send"
          >
            <Send size={18} color={theme.onPrimary} />
          </TouchableOpacity>
        </View>
      ) : (
        <View style={[styles.closed, { backgroundColor: theme.surface, borderTopColor: theme.border, paddingBottom: Math.max(insets.bottom, 12) }]}>
          <Lock size={16} color={theme.textSecondary} />
          <Text style={{ color: theme.textSecondary, flex: 1 }}>
            {event.status === 'published' ? 'The chat opens when the event starts.' : 'The event is over. This chat is read-only.'}
          </Text>
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth },
  title: { flex: 1, fontSize: 17, fontWeight: '700' },
  list: { padding: 12, gap: 6, flexGrow: 1 },
  bubbleRow: { flexDirection: 'row' },
  right: { justifyContent: 'flex-end' },
  left: { justifyContent: 'flex-start' },
  bubble: { maxWidth: '78%', borderRadius: 18, paddingHorizontal: 14, paddingVertical: 9 },
  image: { width: 200, height: 160, borderRadius: 12 },
  empty: { textAlign: 'center', marginTop: 40, transform: [{ scaleY: -1 }] },
  composer: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, paddingHorizontal: 12, paddingTop: 8, borderTopWidth: StyleSheet.hairlineWidth },
  input: { flex: 1, minHeight: 40, maxHeight: 120, borderWidth: 1, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 10, fontSize: 15 },
  send: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  closed: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth },
});
