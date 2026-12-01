import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Image, KeyboardAvoidingView, Platform, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { BadgeCheck, ChevronLeft, Image as ImageIcon, Lock, Send } from 'lucide-react-native';

import { useWebSocket } from '../../../app/providers/WebSocketProvider';
import type { Message } from '../../../services/api/chat';
import type { Gif } from '../../../services/api/gif/types';
import { useEventChats } from '../../../services/api/event';
import { uploadMedia } from '../../../services/mediaUpload';
import { compressImage } from '../../../shared/utils/imageCompressor';
import { sentAtText } from '../../../shared/utils/sentAt';
import { PhotoViewer } from '../../../shared/components/PhotoViewer';
import { font, glass, VERIFIED_BLUE } from '../../../shared/theme/theme';
import { ChatVideo } from '../../chat/components/ChatVideo';
import { GifPicker } from '../../chat/components/GifPicker';
import { useChatStore } from '../../../store/useChatStore';
import { useUserStore } from '../../../store/useUserStore';
import EventStatusBar from '../components/EventStatusBar';
import PersonAvatar from '../components/PersonAvatar';
import { useEventContext } from '../EventThemeContext';
import { usePhotoGate } from '../../chat/usePhotoGate';
import { showAlert } from '../../../shared/alert/showAlert';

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
  const { fetchMessages, setActiveConversationId, refreshMessageMedia, isLoading } = useChatStore();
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

  // Pick a photo or video, upload it, then send a message pointing at it
  // (the same flow as the app's chats).
  const attach = async () => {
    if (attaching || !open) return;
    try {
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images', 'videos'], quality: 1 });
      if (result.canceled || !result.assets?.length) return;
      setAttaching(true);
      const asset = result.assets[0];
      const isVideo = asset.type === 'video';
      const photo = isVideo ? null : await compressImage(asset.uri, asset);
      const mediaId = await uploadMedia(photo?.uri ?? asset.uri, {
        purpose: 'chat_attachment',
        mimeType: isVideo ? asset.mimeType : 'image/jpeg',
        meta: {
          width: (photo?.width ?? asset.width) || undefined,
          height: (photo?.height ?? asset.height) || undefined,
          duration_ms: isVideo && asset.duration ? Math.round(asset.duration) : undefined,
        },
      });
      sendMessage(conversationId, '', isVideo ? 'video' : 'image', {}, mediaId);
    } catch (err: any) {
      showAlert('Upload failed', err?.response?.data?.message || err?.message || 'Could not send the attachment.');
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

  const bubble = ({ item }: { item: Message }) => {
    const mine = item.sender_id === myId;
    const media = item.type === 'gif' ? item.content : item.media?.url;
    const ratio = item.media?.width && item.media?.height ? item.media.width / item.media.height : undefined;
    const isMedia = !!media && (item.type === 'image' || item.type === 'gif' || item.type === 'video');
    return (
      <View style={[styles.bubbleRow, mine ? styles.right : styles.left]}>
        <View
          style={[
            styles.bubble,
            mine ? styles.mine : styles.theirs,
            isMedia && styles.mediaBubble,
            mine ? { backgroundColor: theme.primary } : { backgroundColor: theme.surface, borderColor: theme.border, borderWidth: 1 },
          ]}
        >
          {(item.type === 'image' || item.type === 'gif') && media ? (
            <TouchableOpacity
              activeOpacity={0.9}
              onPress={() => setViewing({ url: media, title: mine ? 'You' : name || 'Photo', subtitle: sentAtText(item.created_at) })}
              accessibilityRole="imagebutton"
              accessibilityLabel={mine ? 'Photo you sent. Open it' : `Photo from ${name}. Open it`}
            >
              <Image
                source={{ uri: media }}
                style={[styles.image, ratio ? { aspectRatio: ratio, height: undefined } : null]}
                onError={item.type === 'image' ? mediaFailed : undefined}
              />
            </TouchableOpacity>
          ) : item.type === 'video' && media ? (
            <ChatVideo key={media} uri={media} aspectRatio={ratio} durationMs={item.media?.duration_ms} onError={mediaFailed} style={styles.video} />
          ) : item.type === 'image' || item.type === 'video' ? (
            <Text style={[styles.missing, { color: mine ? theme.onPrimary : theme.text }]}>Attachment unavailable</Text>
          ) : (
            <Text style={[styles.text, { color: mine ? theme.onPrimary : theme.text }]}>{item.content}</Text>
          )}
        </View>
      </View>
    );
  };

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
            accessibilityLabel={photos.locked ? 'Send a photo or video, for subscribers' : 'Send a photo or video'}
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

const styles = StyleSheet.create({
  fill: { flex: 1 },
  round: { borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingBottom: 12, borderBottomWidth: 1 },
  headerButton: { width: 44, height: 44, borderWidth: 1, marginRight: -2 },
  titleRow: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 },
  title: { ...font('extrabold', 17), flexShrink: 1 },
  list: { paddingHorizontal: 12, paddingVertical: 16, gap: 8, flexGrow: 1 },
  bubbleRow: { flexDirection: 'row' },
  right: { justifyContent: 'flex-end' },
  left: { justifyContent: 'flex-start' },
  bubble: { maxWidth: '76%', paddingHorizontal: 14, paddingVertical: 10 },
  mine: { borderTopLeftRadius: 22, borderTopRightRadius: 22, borderBottomLeftRadius: 22, borderBottomRightRadius: 6 },
  theirs: { borderTopLeftRadius: 22, borderTopRightRadius: 22, borderBottomLeftRadius: 6, borderBottomRightRadius: 22 },
  mediaBubble: { paddingHorizontal: 0, paddingVertical: 0, overflow: 'hidden' },
  image: { width: 200, height: 160 },
  video: { borderRadius: 0, marginBottom: 0 },
  text: { ...font('medium', 15, 21) },
  missing: { ...font('medium', 13), fontStyle: 'italic', opacity: 0.75 },
  empty: { ...font('medium', 13), textAlign: 'center', marginTop: 40, transform: [{ scaleY: -1 }] },
  composer: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, paddingHorizontal: 10, paddingTop: 10 },
  tool: { width: 46, height: 46, borderWidth: 1 },
  locked: { opacity: 0.45 },
  inputPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 46,
    paddingLeft: 16,
    paddingRight: 8,
    borderRadius: 23,
    borderWidth: 1,
  },
  input: { ...font('medium', 15, 20), flex: 1, minWidth: 0, paddingTop: 12, paddingBottom: 12, maxHeight: 120 },
  gif: { height: 30, paddingHorizontal: 8, borderRadius: 8, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  gifText: { ...font('extrabold', 11) },
  send: {
    width: 46,
    height: 46,
    shadowOpacity: 0.3,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  dimmed: { opacity: 0.5 },
  closed: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 52,
    marginHorizontal: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 22,
    borderWidth: 1,
  },
  closedText: { ...font('semibold', 14, 19), flex: 1 },
});
