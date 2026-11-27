import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  Platform,
  Image,
  ActivityIndicator,
  Modal,
  Alert,
} from 'react-native';
import { Send, Image as ImageIcon, Smile, ChevronLeft, MoreVertical, Check, CheckCheck, CheckCircle2, Ban } from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { useKeyboardHandler } from 'react-native-keyboard-controller';
import { useRoute, useNavigation } from '@react-navigation/native';
import { GifPicker } from '../components/GifPicker';
import { Gif } from '../../../services/api/gif/types';
import { useChatStore } from '../../../store/useChatStore';
import { useReportStore } from '../../../store/useReportStore';
import { useWebSocket } from '../../../shared/hooks/useWebSocket';
import { useUserStore } from '../../../store/useUserStore';
import { ScreenLayout } from '../../../shared/components/layout/ScreenLayout';
import { ScreenWithHeader } from '../../../shared/components/layout/ScreenWithHeader';
import { useTheme } from '../../../shared/hooks/useTheme';
import { NotifeeService } from '../../../services/notifications/NotifeeService';
import { entityApi } from '../../../services/api/entity';
import { Profile } from '../../../shared/types/profile';
import { DEFAULT_IMAGES } from '../../../shared/constants/images';
import { getImageSource } from '../../../shared/utils/image';
import { mapEntityToProfile } from '../../../utils/userMapper';
import GroupGridPhoto from '../../dashboard/components/GroupLikeGrid';
import { uploadMedia } from '../../../services/mediaUpload';
import { ChatVideo } from '../components/ChatVideo';
import { compressImage } from '../../../shared/utils/imageCompressor';
import ExpandedProfileModal from '../../dashboard/components/ExpandedProfileModal';
import { useBlock, useUnblock } from '../../../services/api/block';
import { presenceLabel } from '../../../utils/presence';

const InputBar = ({ colors, isDark, inputText, handleInputChange, handleSend, handleToggleGifs, handleAttach, isAttaching }: any) => {
  return (
    <View style={[styles.inputContainer, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
      <TouchableOpacity
        style={styles.attachButton}
        onPress={() => handleToggleGifs()}
      >
        <Smile color={colors.textSecondary} size={24} />
      </TouchableOpacity>

      <TextInput
        style={[styles.input, { backgroundColor: isDark ? colors.background : '#f3f4f6', color: colors.text }]}
        placeholder="Type a message..."
        placeholderTextColor={colors.textSecondary}
        value={inputText}
        onChangeText={handleInputChange}
        multiline
      />

      <TouchableOpacity style={styles.attachButton} onPress={handleAttach} disabled={isAttaching}>
        {isAttaching
          ? <ActivityIndicator size="small" color={colors.textSecondary} />
          : <ImageIcon color={colors.textSecondary} size={24} />}
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.sendButton, !inputText.trim() && (isDark ? { backgroundColor: '#450a0a' } : styles.sendButtonDisabled)]}
        onPress={handleSend}
        disabled={!inputText.trim()}
      >
        <Send color="white" size={20} />
      </TouchableOpacity>
    </View>
  );
};

/** Shown instead of the input when a block locked the chat. */
const BlockedBar = ({ colors, blockedByMe, isGroup, onUnblock, isWorking }: any) => (
  <View style={[styles.blockedBar, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
    <Ban color={colors.textSecondary} size={18} />
    <Text style={[styles.blockedText, { color: colors.textSecondary }]}>
      {blockedByMe
        ? `You blocked this ${isGroup ? 'group' : 'person'}. Unblock to send messages.`
        : "You can't reply to this conversation."}
    </Text>
    {blockedByMe && (
      <TouchableOpacity onPress={onUnblock} disabled={isWorking}>
        {isWorking
          ? <ActivityIndicator size="small" color={colors.primary} />
          : <Text style={[styles.unblockText, { color: colors.primary }]}>Unblock</Text>}
      </TouchableOpacity>
    )}
  </View>
);

export default function ChatDetailScreen() {
  const { colors, isDark } = useTheme();
  const route = useRoute();
  const navigation = useNavigation<any>();
  const { conversationId, participantName, participantPhoto, isVerified, participantId, type, avatarUrls, swiperEntityId } = route.params as any;

  const [inputText, setInputText] = useState('');
  const [selectedProfile, setSelectedProfile] = useState<Profile | null>(null);
  const [isProfileVisible, setIsProfileVisible] = useState(false);
  const [showActionSheet, setShowActionSheet] = useState(false);
  const [, setIsLoadingProfile] = useState(false);
  const [showGifPicker, setShowGifPicker] = useState(false);
  const { messages, fetchMessages, refreshMessageMedia, setActiveConversationId, resetUnreadCount, typingStatus, unmatchUser, hasMoreMessages, isLoading } = useChatStore();
  const { sendMessage, sendTyping, sendReadReceipt } = useWebSocket();
  const [isAttaching, setIsAttaching] = useState(false);
  const lastMediaRefreshRef = useRef(0);
  const { userData } = useUserStore();
  const flatListRef = useRef<FlatList>(null);

  // Whether a block locked this chat (kept up to date by the chat list and
  // by block / unblock below).
  const conversation = useChatStore((state) =>
    state.conversations.find((c) => c.id === conversationId) ?? state.newMatches.find((c) => c.id === conversationId)
  );
  const setConversationBlock = useChatStore((state) => state.setConversationBlock);
  const isBlocked = !!conversation?.is_blocked;
  const blockedByMe = !!conversation?.blocked_by_me;
  const isGroup = type === 'group' || conversation?.entity?.type === 'group';
  const blockMutation = useBlock();
  const unblockMutation = useUnblock();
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

  const isTypingRef = useRef(false);
  const typingTimerRef = useRef<NodeJS.Timeout | null>(null);
  const isInitialLoad = useRef(true);

  const hasMore = hasMoreMessages[conversationId] ?? true;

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
      if (typingTimerRef.current) {
        clearTimeout(typingTimerRef.current);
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

  // Pick a photo or video, upload it through the media flow, then send a
  // message that references the uploaded media.
  const handleAttach = async () => {
    if (isAttaching) return;
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images', 'videos'],
        quality: 1,
      });
      if (result.canceled || !result.assets?.length) return;

      setIsAttaching(true);
      const asset = result.assets[0];
      const isVideo = asset.type === 'video';

      // Photos are re-encoded to a reasonably sized JPEG; videos go as they are.
      const uri = isVideo ? asset.uri : await compressImage(asset.uri);
      const mediaId = await uploadMedia(uri, {
        purpose: 'chat_attachment',
        mimeType: isVideo ? asset.mimeType : 'image/jpeg',
        meta: {
          width: asset.width || undefined,
          height: asset.height || undefined,
          duration_ms: isVideo && asset.duration ? Math.round(asset.duration) : undefined,
        },
      });

      sendMessage(conversationId, '', isVideo ? 'video' : 'image', {}, mediaId);
    } catch (err: any) {
      console.error('[Chat] Attachment failed:', err);
      Alert.alert('Upload failed', err?.response?.data?.errors || err?.message || 'Could not send the attachment.');
    } finally {
      setIsAttaching(false);
    }
  };

  const handleSend = () => {
    if (inputText.trim()) {
      sendMessage(conversationId, inputText.trim());
      setInputText('');

      if (isTypingRef.current) {
        isTypingRef.current = false;
        if (typingTimerRef.current) {
          clearTimeout(typingTimerRef.current);
        }
        sendTyping(conversationId, 'idle');
      }
    }
  };

  const handleInputChange = (text: string) => {
    setInputText(text);

    if (text.length > 0) {
      if (!isTypingRef.current) {
        isTypingRef.current = true;
        sendTyping(conversationId, 'typing');
      }

      if (typingTimerRef.current) {
        clearTimeout(typingTimerRef.current);
      }

      typingTimerRef.current = setTimeout(() => {
        isTypingRef.current = false;
        sendTyping(conversationId, 'idle');
      }, 2000);
    } else {
      if (isTypingRef.current) {
        isTypingRef.current = false;
        if (typingTimerRef.current) {
          clearTimeout(typingTimerRef.current);
        }
        sendTyping(conversationId, 'idle');
      }
    }
  };

  const handleToggleGifs = () => {
    setShowGifPicker(!showGifPicker);
  };

  const handleGifSelect = (gif: Gif) => {
    sendMessage(conversationId, gif.url, 'gif');
    setShowGifPicker(false);
  };

  const handleMore = () => {
    setShowActionSheet(true);
  };

  const handleUnmatch = () => {
    setShowActionSheet(false);
    if (!participantId || !conversationId) {
      return;
    }

    Alert.alert(
      'Unmatch User',
      'Are you sure you want to unmatch? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Unmatch',
          style: 'destructive',
          onPress: async () => {
            try {
              await unmatchUser(participantId, conversationId, swiperEntityId);
              navigation.goBack();
            } catch {
              Alert.alert('Error', 'Failed to unmatch user. Please try again later.');
            }
          }
        }
      ]
    );
  };

  const handleBlock = () => {
    setShowActionSheet(false);
    if (!participantId) return;
    const what = isGroup ? 'this group' : participantName || 'this person';
    Alert.alert(
      isGroup ? 'Block Group' : 'Block User',
      `You and ${what} will no longer see each other. This chat stays, but nobody can send new messages. You can unblock in Settings.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Block',
          style: 'destructive',
          onPress: async () => {
            try {
              await blockMutation.mutateAsync(participantId);
              setConversationBlock(conversationId, true, true);
            } catch {
              Alert.alert('Error', 'Failed to block. Please try again later.');
            }
          },
        },
      ]
    );
  };

  const openReport = useReportStore((state) => state.open);

  const handleReport = () => {
    setShowActionSheet(false);
    if (!participantId) return;
    // iOS cannot show a modal while another one is still closing.
    setTimeout(
      () =>
        openReport({
          entityId: participantId,
          name: participantName,
          isGroup,
          conversationId,
          onBlocked: () => setConversationBlock(conversationId, true, true),
        }),
      Platform.OS === 'ios' ? 400 : 0
    );
  };

  const handleUnblock = async () => {
    setShowActionSheet(false);
    if (!participantId) return;
    try {
      await unblockMutation.mutateAsync(participantId);
      setConversationBlock(conversationId, false, false);
    } catch {
      Alert.alert('Error', 'Failed to unblock. Please try again later.');
    }
  };

  const handleViewProfile = async () => {
    if (!participantId) return;
    if (isBlocked) {
      Alert.alert('Profile unavailable', 'This profile is hidden because of a block.');
      return;
    }
    setIsLoadingProfile(true);
    try {
      const entity = await entityApi.getEntity(participantId);
      const profile = mapEntityToProfile(entity, {
        latitude: userData.latitude || 0,
        longitude: userData.longitude || 0
      });

      if (!profile) {
        throw new Error('Invalid entity data');
      }

      setSelectedProfile(profile);
      setIsProfileVisible(true);
    } catch (err) {
      console.error('Failed to fetch profile:', err);
      Alert.alert('Error', 'Could not load profile details');
    } finally {
      setIsLoadingProfile(false);
    }
  };

  const handleLoadMore = () => {
    if (!hasMore || isLoading) return;
    fetchMessages(conversationId, 50, conversationMessages.length);
  };

  const renderFooter = () => {
    if (!isLoading || conversationMessages.length === 0) return null;
    return (
      <View style={styles.loadingFooter}>
        <ActivityIndicator size="small" color={colors.primary} />
      </View>
    );
  };

  // An attachment that fails to load has most likely outlived its signed URL
  // (a chat left open for a long time). Ask for fresh URLs, at most once every
  // 30 seconds so a genuinely missing file cannot cause a request loop.
  const handleAttachmentError = () => {
    const now = Date.now();
    if (now - lastMediaRefreshRef.current < 30 * 1000) return;
    lastMediaRefreshRef.current = now;
    refreshMessageMedia(conversationId);
  };

  // Uploaded attachments: an image renders inline, a video plays inside the
  // bubble once tapped. (GIFs come from the GIF provider and are rendered
  // separately.)
  const renderAttachment = (item: any) => {
    const media = item.media;
    const aspectRatio = media?.width && media?.height ? media.width / media.height : undefined;

    if (item.type === 'image' && media?.url) {
      return (
        <Image
          source={{ uri: media.url }}
          style={[styles.attachmentImage, { aspectRatio: aspectRatio ?? 1 }]}
          resizeMode="cover"
          onError={handleAttachmentError}
        />
      );
    }

    if (item.type === 'video' && media?.url) {
      // Keyed by URL so a refreshed URL gives the player a new source.
      return <ChatVideo key={media.url} uri={media.url} aspectRatio={aspectRatio} durationMs={media.duration_ms} onError={handleAttachmentError} />;
    }

    if (item.type === 'image' || item.type === 'video') {
      return <Text style={styles.attachmentMissing}>Attachment unavailable</Text>;
    }
    return null;
  };

  const renderMessage = ({ item }: { item: any }) => {
    const isMine = item.sender_id === userData.id;
    const isGroup = type === 'group';

    return (
      <View style={[styles.messageWrapper, isMine ? styles.myMessageWrapper : styles.theirMessageWrapper]}>
        {!isMine && isGroup && (
          <Image
            source={getImageSource(item.sender_photo_url, DEFAULT_IMAGES.USER_AVATAR)}
            style={styles.messageSenderAvatar}
          />
        )}
        <View style={[styles.messageContentContainer, isMine ? { alignItems: 'flex-end' } : { alignItems: 'flex-start' }]}>
          {!isMine && isGroup && (
            <Text style={[styles.messageSenderName, { color: colors.textSecondary }]}>
              {item.sender_name?.split(' ')[0]}
            </Text>
          )}
          <View style={[styles.messageBubble, isMine ? styles.myBubble : [styles.theirBubble, { backgroundColor: colors.surface, borderColor: colors.border }]]}>
            {item.type === 'gif' ? (
              <Image
                source={{ uri: item.content }}
                style={[styles.gifContent, { aspectRatio: item.metadata?.image_width && item.metadata?.image_height ? item.metadata.image_width / item.metadata.image_height : 1 }]}
                resizeMode="contain"
              />
            ) : (
              <>
                {renderAttachment(item)}
                {!!item.content && (
                  <Text style={[styles.messageText, isMine ? styles.myMessageText : [styles.theirMessageText, { color: colors.text }]]}>
                    {item.content}
                  </Text>
                )}
              </>
            )}
            <View style={styles.messageFooter}>
              <Text style={[styles.timestamp, isMine ? styles.myTimestamp : styles.theirTimestamp]}>
                {new Date(item.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </Text>
              {isMine && (
                <View style={styles.statusIcon}>
                  {item.is_read ? <CheckCheck size={12} color="#fff" /> : <Check size={12} color="#fff" />}
                </View>
              )}
            </View>
          </View>
        </View>
      </View>
    );
  };

  return (
    <ScreenLayout>
      <ScreenWithHeader>
        <View style={[styles.header, { backgroundColor: colors.surface }]}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <ChevronLeft color={colors.text} size={28} />
          </TouchableOpacity>

          <TouchableOpacity style={styles.headerInfo} onPress={handleViewProfile}>
            {type === 'group' && avatarUrls && avatarUrls.length > 0 ? (
              <GroupGridPhoto
                photos={avatarUrls}
                style={[styles.avatar, { backgroundColor: colors.surface }]}
              />
            ) : (
              <Image source={getImageSource(participantPhoto, DEFAULT_IMAGES.USER_AVATAR)} style={[styles.avatar, { backgroundColor: colors.surface }]} />
            )}
            <View style={{ flex: 1, justifyContent: 'center' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={[styles.headerName, { color: colors.text }]} numberOfLines={1}>{participantName}</Text>
                {!!isVerified && (
                  <CheckCircle2 size={16} color="#3b82f6" fill="#3b82f6" style={{ marginLeft: 6, flexShrink: 0 }} />
                )}
              </View>
              {otherUserTyping === 'typing' ? (
                <Text style={[styles.typingText, { color: colors.textSecondary }]}>typing...</Text>
              ) : activity ? (
                <Text style={[styles.activityText, { color: presence?.online ? '#10b981' : colors.textSecondary }]}>{activity}</Text>
              ) : null}
            </View>
          </TouchableOpacity>

          <TouchableOpacity style={styles.moreButton} onPress={handleMore}>
            <MoreVertical color={colors.textSecondary} size={24} />
          </TouchableOpacity>
        </View>
      </ScreenWithHeader>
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
          <BlockedBar
            colors={colors}
            blockedByMe={blockedByMe}
            isGroup={isGroup}
            onUnblock={handleUnblock}
            isWorking={unblockMutation.isPending}
          />
        ) : (
          <InputBar
            colors={colors}
            isDark={isDark}
            inputText={inputText}
            handleInputChange={handleInputChange}
            handleSend={handleSend}
            handleToggleGifs={handleToggleGifs}
            handleAttach={handleAttach}
            isAttaching={isAttaching}
          />
        )}

        {showGifPicker && (
          <GifPicker
            onGifSelect={handleGifSelect}
            onClose={() => setShowGifPicker(false)}
          />
        )}
      </Animated.View>

      {isProfileVisible && selectedProfile && (
        <ExpandedProfileModal
          profile={selectedProfile}
          onClose={() => setIsProfileVisible(false)}
          showActions={false}
        />
      )}

      {/* Action Sheet Modal */}
      <Modal
        visible={showActionSheet}
        transparent
        animationType="slide"
        onRequestClose={() => setShowActionSheet(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowActionSheet(false)}
        >
          <View style={[styles.actionSheet, { backgroundColor: colors.surface }]}>
            <View style={styles.actionSheetHandle} />
            <TouchableOpacity
              style={[styles.actionButton, { borderBottomColor: colors.border }]}
              onPress={handleUnmatch}
            >
              <Text style={[styles.actionButtonText, { color: colors.text }]}>Unmatch</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.actionButton, { borderBottomColor: colors.border }]}
              onPress={handleReport}
            >
              <Text style={[styles.actionButtonText, { color: '#ef4444' }]}>
                {isGroup ? 'Report Group' : 'Report User'}
              </Text>
            </TouchableOpacity>

            {blockedByMe ? (
              <TouchableOpacity
                style={[styles.actionButton, { borderBottomColor: colors.border }]}
                onPress={handleUnblock}
              >
                <Text style={[styles.actionButtonText, { color: colors.text }]}>
                  {isGroup ? 'Unblock Group' : 'Unblock User'}
                </Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={[styles.actionButton, { borderBottomColor: colors.border }]}
                onPress={handleBlock}
              >
                <Text style={[styles.actionButtonText, { color: '#ef4444' }]}>
                  {isGroup ? 'Block Group' : 'Block User'}
                </Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={[styles.actionButton, styles.cancelButton, { backgroundColor: isDark ? colors.background : '#f3f4f6' }]}
              onPress={() => setShowActionSheet(false)}
            >
              <Text style={[styles.cancelButtonText, { color: colors.text }]}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    height: 60,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  backButton: {
    padding: 4,
  },
  headerInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 12,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#e5e7eb',
  },
  headerName: {
    fontSize: 18,
    fontWeight: '700',
    marginLeft: 12,
    flexShrink: 1,
  },
  activityText: {
    fontSize: 12,
    marginLeft: 12,
    fontWeight: '500',
  },
  typingText: {
    fontSize: 12,
    marginLeft: 12,
    fontStyle: 'italic',
  },
  moreButton: {
    padding: 8,
  },
  messagesListBase: {
    flex: 1,
  },
  messagesListContent: {
    paddingHorizontal: 16,
    paddingVertical: 20,
    flexGrow: 1,
  },
  messageWrapper: {
    marginVertical: 4,
    paddingVertical: 4,
    flexDirection: 'row',
    width: '100%',
  },
  myMessageWrapper: {
    justifyContent: 'flex-end',
  },
  theirMessageWrapper: {
    justifyContent: 'flex-start',
  },
  messageContentContainer: {
    maxWidth: '80%',
  },
  messageSenderAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    marginRight: 8,
    alignSelf: 'flex-end',
    marginBottom: 2,
  },
  messageSenderName: {
    fontSize: 11,
    fontWeight: '600',
    marginLeft: 4,
    marginBottom: 2,
  },
  messageBubble: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 1,
  },
  myBubble: {
    backgroundColor: '#ef4444',
    borderBottomRightRadius: 4,
  },
  theirBubble: {
    borderBottomLeftRadius: 4,
    borderWidth: 1,
  },
  messageText: {
    fontSize: 15,
    lineHeight: 20,
  },
  attachmentImage: {
    width: 220,
    maxHeight: 320,
    borderRadius: 12,
    marginBottom: 4,
    backgroundColor: '#0002',
  },
  attachmentMissing: {
    fontSize: 13,
    fontStyle: 'italic',
    opacity: 0.7,
    color: '#6b7280',
  },
  myMessageText: {
    color: '#fff',
  },
  theirMessageText: {
    color: '#1f2937',
  },
  gifContent: {
    width: 200,
    height: 200,
    borderRadius: 12,
  },
  messageFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginTop: 4,
  },
  timestamp: {
    fontSize: 10,
    opacity: 0.7,
  },
  myTimestamp: {
    color: '#fff',
    marginRight: 4,
  },
  theirTimestamp: {
    color: '#9ca3af',
  },
  loadingFooter: {
    paddingVertical: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusIcon: {
    marginLeft: 2,
  },
  blockedBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderTopWidth: 1,
  },
  blockedText: {
    flex: 1,
    fontSize: 13,
  },
  unblockText: {
    fontSize: 14,
    fontWeight: '700',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
  },
  attachButton: {
    padding: 10,
  },
  input: {
    flex: 1,
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 10,
    maxHeight: 120,
    fontSize: 15,
    marginHorizontal: 4,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#ef4444',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  sendButtonDisabled: {
    backgroundColor: '#fca5a5',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  actionSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingBottom: Platform.OS === 'ios' ? 40 : 20,
  },
  actionSheetHandle: {
    width: 40,
    height: 4,
    backgroundColor: '#cbd5e1',
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 20,
  },
  actionSheetTitle: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 10,
  },
  actionButton: {
    paddingVertical: 18,
    borderBottomWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  cancelButton: {
    borderBottomWidth: 0,
    marginTop: 15,
    borderRadius: 16,
  },
  cancelButtonText: {
    fontWeight: 'bold',
  },
});
