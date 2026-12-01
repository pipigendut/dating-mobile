import React, { useState, useEffect, useRef } from 'react';
import { View, FlatList, ActivityIndicator } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { useKeyboardHandler } from 'react-native-keyboard-controller';
import { useRoute, useNavigation } from '@react-navigation/native';
import { GifPicker } from '../components/GifPicker';
import { usePhotoGate } from '../usePhotoGate';
import { useChatStore } from '../../../store/useChatStore';
import type { Message } from '../../../services/api/chat';
import { useWebSocket } from '../../../shared/hooks/useWebSocket';
import { useUserStore } from '../../../store/useUserStore';
import { ScreenLayout } from '../../../shared/components/layout/ScreenLayout';
import { useTheme } from '../../../shared/hooks/useTheme';
import { NotifeeService } from '../../../services/notifications/NotifeeService';
import { sentAtText } from '../../../shared/utils/sentAt';
import { PhotoViewer } from '../../../shared/components/PhotoViewer';
import ExpandedProfileModal from '../../dashboard/components/ExpandedProfileModal';
import { presenceLabel } from '../../../utils/presence';
import { ChatHeader } from '../components/ChatHeader';
import { MessageBubble } from '../components/MessageBubble';
import { ChatInputBar } from '../components/ChatInputBar';
import { ChatBlockedBar } from '../components/ChatBlockedBar';
import { ChatActionSheet } from '../components/ChatActionSheet';
import { useChatComposer } from '../hooks/useChatComposer';
import { useChatModeration } from '../hooks/useChatModeration';
import { useParticipantProfile } from '../hooks/useParticipantProfile';
import { styles } from './ChatDetailScreen.styles';

export default function ChatDetailScreen() {
  const { colors } = useTheme();
  const route = useRoute();
  const navigation = useNavigation<any>();
  const { conversationId, participantName, participantPhoto, isVerified, participantId, type, avatarUrls, swiperEntityId } = route.params as any;

  const { messages, fetchMessages, fetchOlderMessages, refreshMessageMedia, setActiveConversationId, resetUnreadCount, typingStatus, loadingOlder } = useChatStore();
  const { sendMessage, sendTyping, sendReadReceipt } = useWebSocket();
  const composer = useChatComposer(conversationId, sendMessage, sendTyping);
  const photos = usePhotoGate();
  const lastMediaRefreshRef = useRef(0);
  const { userData } = useUserStore();
  const flatListRef = useRef<FlatList>(null);

  // Whether a block locked this chat (kept up to date by the chat list and
  // by block / unblock below).
  const conversation = useChatStore((state) =>
    state.conversations.find((c) => c.id === conversationId) ?? state.newMatches.find((c) => c.id === conversationId)
  );
  const isBlocked = !!conversation?.is_blocked;
  const blockedByMe = !!conversation?.blocked_by_me;
  const isGroup = type === 'group' || conversation?.entity?.type === 'group';
  const moderation = useChatModeration({ conversationId, participantId, participantName, swiperEntityId, isGroup, navigation });
  const profile = useParticipantProfile(participantId, isBlocked);
  const conversationMessages = messages[conversationId] || [];
  const otherUserTyping = typingStatus[conversationId];
  const presence = useChatStore((state) => state.presence[conversationId]);
  // "Active 5m ago" moves on by itself: re-read it every minute.
  const [presenceNow, setPresenceNow] = useState(Date.now());
  useEffect(() => {
    if (!presence || presence.online) return;
    const timer = setInterval(() => setPresenceNow(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, [presence]);
  const activity = presenceLabel(presence, presenceNow);

  const keyboardHeight = useSharedValue(0);

  const isInitialLoad = useRef(true);


  useKeyboardHandler({
    onStart: (e) => {
      'worklet';
      keyboardHeight.value = Math.abs(e.height);
    },
    onMove: (e) => {
      'worklet';
    },
    onEnd: (e) => {
      'worklet';
      keyboardHeight.value = Math.abs(e.height);
    },
  }, []);

  const containerAnimatedStyle = useAnimatedStyle(() => ({
    paddingBottom: keyboardHeight.value,
  }));

  useEffect(() => {
    setActiveConversationId(conversationId);

    if (!messages[conversationId] || isInitialLoad.current) {
      fetchMessages(conversationId);
      isInitialLoad.current = false;
    }

    resetUnreadCount(conversationId);
    NotifeeService.cancelConversationNotifications(conversationId);

    return () => {
      setActiveConversationId(null);
      if (composer.typingTimerRef.current) {
        clearTimeout(composer.typingTimerRef.current);
      }
    };
  }, [conversationId]);

  useEffect(() => {
    if (conversationMessages.length > 0) {
      const lastMessage = conversationMessages[0];
      if (lastMessage.sender_id !== userData.id) {
        sendReadReceipt(conversationId, lastMessage.id);
        resetUnreadCount(conversationId);
      }
    }
  }, [conversationId, messages[conversationId], sendReadReceipt, resetUnreadCount, userData.id]);

  // Older messages, a page at a time (the store keeps one request going).
  const handleLoadMore = () => fetchOlderMessages(conversationId);

  const renderFooter = () => {
    if (!loadingOlder[conversationId]) return null;
    return (
      <View style={styles.loadingFooter}>
        <ActivityIndicator size="small" color={colors.primary} />
      </View>
    );
  };

  // An attachment that fails to load has most likely outlived its signed URL
  // (a chat left open for a long time). Ask for fresh URLs, at most once every
  // 30 seconds so a genuinely missing file cannot cause a request loop.
  // A photo or GIF tapped in the chat, full screen.
  const [viewing, setViewing] = useState<{ url: string; title: string; subtitle: string } | null>(null);
  const openPhoto = (url: string, item: Message) =>
    setViewing({
      url,
      title: item.sender_id === userData.id ? 'You' : (type === 'group' ? item.sender_name : participantName) || 'Photo',
      subtitle: sentAtText(item.created_at),
    });

  const handleAttachmentError = () => {
    const now = Date.now();
    if (now - lastMediaRefreshRef.current < 30 * 1000) return;
    lastMediaRefreshRef.current = now;
    refreshMessageMedia(conversationId);
  };

  const renderMessage = ({ item }: { item: Message }) => (
    <MessageBubble
      item={item}
      myId={userData.id}
      type={type}
      colors={colors}
      openPhoto={openPhoto}
      onAttachmentError={handleAttachmentError}
    />
  );

  const firstName = participantName?.split(' ')[0];
  const inputPlaceholder = isGroup ? 'Message the group' : firstName ? `Message ${firstName}` : 'Message';

  return (
    <ScreenLayout>
      <ChatHeader
        colors={colors}
        participantName={participantName}
        participantPhoto={participantPhoto}
        isVerified={isVerified}
        type={type}
        avatarUrls={avatarUrls}
        presence={presence}
        otherUserTyping={otherUserTyping}
        activity={activity}
        onBack={() => navigation.goBack()}
        onViewProfile={profile.handleViewProfile}
        onMore={moderation.handleMore}
      />
      <Animated.View style={[styles.container, containerAnimatedStyle]}>
        <FlatList
          ref={flatListRef}
          data={conversationMessages}
          renderItem={renderMessage}
          keyExtractor={(item) => item.id}
          style={styles.messagesListBase}
          contentContainerStyle={styles.messagesListContent}
          inverted
          keyboardShouldPersistTaps="handled"
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.5}
          ListFooterComponent={renderFooter}
        />

        {isBlocked ? (
          <ChatBlockedBar
            colors={colors}
            blockedByMe={blockedByMe}
            isGroup={isGroup}
            onUnblock={moderation.handleUnblock}
            isWorking={moderation.isUnblocking}
          />
        ) : (
          <ChatInputBar
            colors={colors}
            placeholder={inputPlaceholder}
            inputText={composer.inputText}
            handleInputChange={composer.handleInputChange}
            handleSend={composer.handleSend}
            handleToggleGifs={composer.handleToggleGifs}
            handleAttach={composer.handleAttach}
            isAttaching={composer.isAttaching}
            photosLocked={photos.locked}
            explainPhotos={photos.explain}
          />
        )}

        {photos.plans}
        {composer.showGifPicker && (
          <GifPicker
            onGifSelect={composer.handleGifSelect}
            onClose={() => composer.setShowGifPicker(false)}
          />
        )}
      </Animated.View>

      {profile.isProfileVisible && profile.selectedProfile && (
        <ExpandedProfileModal
          profile={profile.selectedProfile}
          onClose={() => profile.setIsProfileVisible(false)}
          showActions={false}
        />
      )}

      <ChatActionSheet
        visible={moderation.showActionSheet}
        colors={colors}
        isGroup={isGroup}
        blockedByMe={blockedByMe}
        onClose={() => moderation.setShowActionSheet(false)}
        onUnmatch={moderation.handleUnmatch}
        onReport={moderation.handleReport}
        onBlock={moderation.handleBlock}
        onUnblock={moderation.handleUnblock}
      />

      <PhotoViewer
        photos={viewing ? [viewing.url] : []}
        index={viewing ? 0 : null}
        onClose={() => setViewing(null)}
        title={viewing?.title}
        subtitle={viewing?.subtitle}
      />
    </ScreenLayout>
  );
}
