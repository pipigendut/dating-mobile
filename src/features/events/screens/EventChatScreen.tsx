import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Platform, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BadgeCheck, ChevronLeft, Image as ImageIcon, Lock, Send } from 'lucide-react-native';

import { useWebSocket } from '../../../app/providers/WebSocketProvider';
import type { Message } from '../../../services/api/chat';
import type { Gif } from '../../../services/api/gif/types';
import { useEventChats } from '../../../services/api/event';
import { pickChatPhoto, uploadChatPhoto } from '../../chat/chatPhoto';
import { PhotoViewer } from '../../../shared/components/PhotoViewer';
import { glass, VERIFIED_BLUE } from '../../../shared/theme/theme';
import { GifPicker } from '../../chat/components/GifPicker';
import { useChatStore } from '../../../store/useChatStore';
import { useUserStore } from '../../../store/useUserStore';
import EventChatBubble from '../components/EventChatBubble';
import EventStatusBar from '../components/EventStatusBar';
import PersonAvatar from '../components/PersonAvatar';
import { useEventContext } from '../EventThemeContext';
import { usePhotoGate } from '../../chat/usePhotoGate';
import { showAlert } from '../../../shared/alert/showAlert';
import { styles } from './EventChatScreen.styles';
import { apiMessage } from '../../../lib/apiError';

const EMPTY: Message[] = [];

/**
 * A chat with someone at the event (no match needed), in the event's colors.
 * Messages go through the same socket and store as the app's chats. It is
 * open while the event runs; after it ends only a match's chat stays open,
 * the others are read-only.
 */
export default function EventChatScreen() {
  const { event, theme } = useEventContext();
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const insets = useSafeAreaInsets();
  const params = route.params as { conversationId: string; name?: string; photo?: string; verified?: boolean };
  const { conversationId } = params;
  // Who it is with (opened from a notification, only the chat is known) and
  // whether it is still open.
  const { data: chats } = useEventChats(event.id);
  const chat = chats?.find((c) => c.conversation_id === conversationId);
  const name = params.name ?? chat?.person.name ?? '';
  const photo = params.photo ?? chat?.person.photo_url;
  const verified = params.verified ?? !!chat?.person.is_verified;
  const myId = useUserStore((s) => s.userData.id);
  const messages = useChatStore((s) => s.messages[conversationId] ?? EMPTY);
  const { fetchMessages, fetchOlderMessages, loadingOlder, setActiveConversationId, refreshMessageMedia, isLoading } = useChatStore();
  const { sendMessage, isConnected } = useWebSocket();
  const [draft, setDraft] = useState('');
  const [showGifs, setShowGifs] = useState(false);
  const [attaching, setAttaching] = useState(false);
  const lastRefresh = useRef(0);
  const photos = usePhotoGate();
  const open = event.my_role === 'participant' && (event.status === 'ongoing' || !!chat?.open);

  useEffect(() => {
    fetchMessages(conversationId);
    setActiveConversationId(conversationId);
    return () => setActiveConversationId(null);
  }, [conversationId, fetchMessages, setActiveConversationId]);

  // Pick a photo, upload it, then send a message pointing at it (the same
  // flow as the app's chats).
  const attach = async () => {
    if (attaching || !open) return;
    try {
      const asset = await pickChatPhoto();
      if (!asset) return;
      setAttaching(true);
      const mediaId = await uploadChatPhoto(asset);
      sendMessage(conversationId, '', 'image', {}, mediaId);
    } catch (err: any) {
      showAlert('Upload failed', apiMessage(err, err?.message || 'Could not send the attachment.'));
    } finally {
      setAttaching(false);
    }
  };

  const sendGif = (gif: Gif) => {
    sendMessage(conversationId, gif.url, 'gif');
    setShowGifs(false);
  };

  // A private attachment whose signed URL ran out: fetch fresh URLs (at most
  // every 30 s, so a missing file cannot loop).
  const mediaFailed = () => {
    if (Date.now() - lastRefresh.current < 30_000) return;
    lastRefresh.current = Date.now();
    refreshMessageMedia(conversationId);
  };

  const send = () => {
    const text = draft.trim();
    if (!text || !open) return;
    if (sendMessage(conversationId, text)) setDraft('');
  };

  // A photo or GIF tapped in the chat, full screen.
  const [viewing, setViewing] = useState<{ url: string; title: string; subtitle: string } | null>(null);

  const bubble = ({ item }: { item: Message }) => (
    <EventChatBubble item={item} myId={myId} name={name} theme={theme} onView={setViewing} onMediaError={mediaFailed} />
  );

  return (
    <KeyboardAvoidingView style={[styles.fill, { backgroundColor: theme.background }]} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <EventStatusBar light={theme.isDark} />
      <View style={[styles.header, { borderBottomColor: theme.border, paddingTop: insets.top + 14 }]}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={[styles.round, styles.headerButton, { backgroundColor: theme.surface, borderColor: theme.border }]}
          accessibilityRole="button"
          accessibilityLabel="Back"
        >
          <ChevronLeft size={22} color={theme.text} strokeWidth={2.6} />
        </TouchableOpacity>
        <PersonAvatar name={name} uri={photo} size={44} />
        <View style={styles.titleRow}>
          <Text style={[styles.title, { color: theme.text }]} numberOfLines={1} accessibilityRole="header">
            {name}
          </Text>
          {verified && <BadgeCheck size={18} color={glass.content} fill={VERIFIED_BLUE} accessibilityLabel="Verified" />}
        </View>
      </View>

      {isLoading && !messages.length ? (
        <ActivityIndicator style={styles.fill} color={theme.primaryText} />
      ) : (
        <FlatList
          inverted
          data={messages}
          keyExtractor={(m) => m.id}
          renderItem={bubble}
          contentContainerStyle={styles.list}
          keyboardShouldPersistTaps="handled"
          // Older messages, a page at a time, as the chat is scrolled up.
          onEndReached={() => fetchOlderMessages(conversationId)}
          onEndReachedThreshold={0.5}
          ListFooterComponent={
            loadingOlder[conversationId] ? <ActivityIndicator style={styles.older} color={theme.textSecondary} /> : null
          }
          ListEmptyComponent={
            <Text style={[styles.empty, { color: theme.textSecondary }]}>You matched at {event.title}. Say hi!</Text>
          }
        />
      )}

      {open && showGifs && <GifPicker onGifSelect={sendGif} onClose={() => setShowGifs(false)} />}
      {open ? (
        <View style={[styles.composer, { paddingBottom: Math.max(insets.bottom, 16) + 10 }]}>
          <TouchableOpacity
            onPress={photos.locked ? photos.explain : attach}
            disabled={attaching || !isConnected}
            style={[styles.round, styles.tool, { backgroundColor: theme.surface, borderColor: theme.border }, photos.locked && styles.locked]}
            accessibilityRole="button"
            accessibilityLabel={photos.locked ? 'Send a photo, for subscribers' : 'Send a photo'}
            accessibilityState={{ disabled: attaching || !isConnected, busy: attaching }}
          >
            {attaching ? <ActivityIndicator color={theme.text} /> : <ImageIcon size={20} color={theme.text} strokeWidth={2} />}
          </TouchableOpacity>
          <View style={[styles.inputPill, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <TextInput
              style={[styles.input, { color: theme.text }]}
              placeholder={isConnected ? 'Message' : 'Connecting…'}
              placeholderTextColor={theme.textSecondary}
              value={draft}
              onChangeText={setDraft}
              multiline
              maxLength={2000}
              accessibilityLabel="Message"
            />
            <TouchableOpacity
              onPress={() => setShowGifs((v) => !v)}
              disabled={!isConnected}
              style={[styles.gif, { borderColor: theme.textSecondary }]}
              hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
              accessibilityRole="button"
              accessibilityLabel="Send a GIF"
            >
              <Text style={[styles.gifText, { color: theme.textSecondary }]}>GIF</Text>
            </TouchableOpacity>
          </View>
          <TouchableOpacity
            style={[
              styles.round,
              styles.send,
              { backgroundColor: theme.primary, shadowColor: theme.primary },
              !(draft.trim() && isConnected) && styles.dimmed,
            ]}
            disabled={!draft.trim() || !isConnected}
            onPress={send}
            accessibilityRole="button"
            accessibilityLabel="Send"
            accessibilityState={{ disabled: !draft.trim() || !isConnected }}
          >
            <Send size={20} color={theme.onPrimary} strokeWidth={2.2} />
          </TouchableOpacity>
        </View>
      ) : (
        <View
          style={[styles.closed, { backgroundColor: theme.surface, borderColor: theme.border, marginBottom: Math.max(insets.bottom, 16) + 10 }]}
          accessibilityRole="text"
          accessibilityLiveRegion="polite"
        >
          <Lock size={18} color={theme.textSecondary} strokeWidth={2.2} />
          <Text style={[styles.closedText, { color: theme.textSecondary }]}>
            {event.status === 'published' ? 'The chat opens when the event starts.' : 'The event is over. This chat is read-only.'}
          </Text>
        </View>
      )}
      {photos.plans}
      <PhotoViewer
        photos={viewing ? [viewing.url] : []}
        index={viewing ? 0 : null}
        onClose={() => setViewing(null)}
        title={viewing?.title}
        subtitle={viewing?.subtitle}
      />
    </KeyboardAvoidingView>
  );
}
