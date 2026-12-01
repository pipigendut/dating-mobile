import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, FlatList, TextInput, TouchableOpacity, Platform, Image, ActivityIndicator, Modal } from 'react-native';
import { Send, Image as ImageIcon, ChevronLeft, MoreHorizontal, Check, CheckCheck, CheckCircle2, Ban } from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { useKeyboardHandler } from 'react-native-keyboard-controller';
import { useRoute, useNavigation } from '@react-navigation/native';
import { GifPicker } from '../components/GifPicker';
import { usePhotoGate } from '../usePhotoGate';
import { Gif } from '../../../services/api/gif/types';
import { useChatStore } from '../../../store/useChatStore';
import type { Message } from '../../../services/api/chat';
import type { MediaResponse } from '../../../services/api/media';
import { useReportStore } from '../../../store/useReportStore';
import { useWebSocket } from '../../../shared/hooks/useWebSocket';
import { useUserStore } from '../../../store/useUserStore';
import { ScreenLayout } from '../../../shared/components/layout/ScreenLayout';
import { useTheme } from '../../../shared/hooks/useTheme';
import { font, radius, VERIFIED_BLUE } from '../../../shared/theme/theme';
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
import { sentAtText } from '../../../shared/utils/sentAt';
import { PhotoViewer } from '../../../shared/components/PhotoViewer';
import ExpandedProfileModal from '../../dashboard/components/ExpandedProfileModal';
import { useBlock, useUnblock } from '../../../services/api/block';
import { presenceLabel } from '../../../utils/presence';
import { showAlert } from '../../../shared/alert/showAlert';

const InputBar = ({ colors, placeholder, inputText, handleInputChange, handleSend, handleToggleGifs, handleAttach, isAttaching, photosLocked, explainPhotos }: any) => {
  const canSend = !!inputText.trim();
  return (
    <View style={styles.inputContainer}>
      <TouchableOpacity
        style={[styles.roundButton, styles.inputButton, { backgroundColor: colors.surface, borderColor: colors.border }, photosLocked && styles.photosLocked]}
        onPress={photosLocked ? explainPhotos : handleAttach}
        disabled={isAttaching}
        accessibilityRole="button"
        accessibilityLabel={photosLocked ? 'Send a photo or video, for subscribers' : 'Send a photo or video'}
      >
        {isAttaching
          ? <ActivityIndicator size="small" color={colors.textSecondary} />
          : <ImageIcon color={colors.text} size={20} />}
      </TouchableOpacity>

      <View style={[styles.inputPill, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <TextInput
          style={[styles.input, { color: colors.text }]}
          placeholder={placeholder}
          placeholderTextColor={colors.textSecondary}
          value={inputText}
          onChangeText={handleInputChange}
          accessibilityLabel="Message"
          multiline
        />
        <TouchableOpacity
          style={[styles.gifButton, { borderColor: colors.textSecondary }]}
          onPress={() => handleToggleGifs()}
          hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
          accessibilityRole="button"
          accessibilityLabel="Send a GIF"
        >
          <Text style={[styles.gifButtonText, { color: colors.textSecondary }]}>GIF</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity
        style={[
          styles.roundButton,
          styles.inputButton,
          styles.sendButton,
          { backgroundColor: colors.primary, shadowColor: colors.primary },
          !canSend && styles.sendButtonDisabled,
        ]}
        onPress={handleSend}
        disabled={!canSend}
        accessibilityRole="button"
        accessibilityLabel="Send"
        accessibilityState={{ disabled: !canSend }}
      >
        <Send color={colors.white} size={20} />
      </TouchableOpacity>
    </View>
  );
};

/** Shown instead of the input when a block locked the chat. */
const BlockedBar = ({ colors, blockedByMe, isGroup, onUnblock, isWorking }: any) => (
  <View style={[styles.blockedBar, { borderTopColor: colors.border }]}>
    <Ban color={colors.textSecondary} size={18} />
    <Text style={[styles.blockedText, { color: colors.textSecondary }]}>
      {blockedByMe
        ? `You blocked this ${isGroup ? 'group' : 'person'}. Unblock to send messages.`
        : "You can't reply to this conversation."}
    </Text>
    {blockedByMe && (
      <TouchableOpacity
        style={[styles.unblockButton, { backgroundColor: colors.surface2 }]}
        onPress={onUnblock}
        disabled={isWorking}
        accessibilityRole="button"
        accessibilityLabel="Unblock"
      >
        {isWorking
          ? <ActivityIndicator size="small" color={colors.primary} />
          : <Text style={[styles.unblockText, { color: colors.text }]}>Unblock</Text>}
      </TouchableOpacity>
    )}
  </View>
);

export default function ChatDetailScreen() {
  const { colors } = useTheme();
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
  const photos = usePhotoGate();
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

      // Photos are made smaller (see compressImage); videos go as they are.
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
      console.error('[Chat] Attachment failed:', err);
      showAlert('Upload failed', err?.response?.data?.errors || err?.message || 'Could not send the attachment.');
    } finally {
      setIsAttaching(false);
    }
  };

  const handleSend = () => {
    if (inputText.trim()) {
      // Kept in the box when the socket is down, to send again.
      if (!sendMessage(conversationId, inputText.trim())) return;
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

    showAlert(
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
              showAlert('Error', 'Failed to unmatch user. Please try again later.');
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
    showAlert(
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
              showAlert('Error', 'Failed to block. Please try again later.');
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
      showAlert('Error', 'Failed to unblock. Please try again later.');
    }
  };

  const handleViewProfile = async () => {
    if (!participantId) return;
    if (isBlocked) {
      showAlert('Profile unavailable', 'This profile is hidden because of a block.');
      return;
    }
    setIsLoadingProfile(true);
    try {
      const entity = await entityApi.getEntity(participantId);
      const profile = mapEntityToProfile(entity);

      if (!profile) {
        throw new Error('Invalid entity data');
      }

      setSelectedProfile(profile);
      setIsProfileVisible(true);
    } catch (err) {
      console.error('Failed to fetch profile:', err);
      showAlert('Error', 'Could not load profile details');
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

  // Uploaded attachments: an image renders inline, a video plays inside the
  // bubble once tapped. (GIFs come from the GIF provider and are rendered
  // separately.)
  const renderAttachment = (item: Message, media: MediaResponse) => {
    const aspectRatio = media.width && media.height ? media.width / media.height : undefined;

    if (item.type === 'image') {
      return (
        <TouchableOpacity activeOpacity={0.9} onPress={() => openPhoto(media.url, item)} accessibilityRole="imagebutton" accessibilityLabel="Open photo">
          <Image
            source={{ uri: media.url }}
            style={[styles.attachmentImage, { aspectRatio: aspectRatio ?? 1, backgroundColor: colors.surface2 }]}
            resizeMode="cover"
            onError={handleAttachmentError}
          />
        </TouchableOpacity>
      );
    }

    // Keyed by URL so a refreshed URL gives the player a new source.
    return <ChatVideo key={media.url} uri={media.url} aspectRatio={aspectRatio} durationMs={media.duration_ms} onError={handleAttachmentError} style={styles.attachmentVideo} />;
  };

  const renderMessage = ({ item }: { item: Message }) => {
    const isMine = item.sender_id === userData.id;
    const isGroup = type === 'group';
    const isGif = item.type === 'gif';
    const hasAttachment = (item.type === 'image' || item.type === 'video') && !!item.media?.url;
    const isMissingAttachment = (item.type === 'image' || item.type === 'video') && !item.media?.url;
    // Media fills its bubble edge to edge, so the time sits below it instead.
    const isMedia = isGif || hasAttachment;
    const bubbleShape = isMine ? styles.myBubble : styles.theirBubble;
    const bubbleColor = isMine ? colors.primary : colors.surface2;
    const textColor = isMine ? colors.white : colors.text;
    const time = new Date(item.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const footer = (onMedia: boolean) => {
      const footerColor = !onMedia && isMine ? colors.white : colors.textSecondary;
      return (
        <View style={[styles.messageFooter, onMedia && styles.mediaFooter]}>
          <Text style={[styles.timestamp, { color: footerColor }, !onMedia && isMine && styles.myTimestamp]}>
            {time}
          </Text>
          {isMine && (
            <View style={[styles.statusIcon, !onMedia && styles.myTimestamp]} accessibilityLabel={item.is_read ? 'Read' : 'Sent'}>
              {item.is_read ? <CheckCheck size={12} color={footerColor} /> : <Check size={12} color={footerColor} />}
            </View>
          )}
        </View>
      );
    };

    return (
      <View style={[styles.messageWrapper, isMine ? styles.myMessageWrapper : styles.theirMessageWrapper]}>
        {!isMine && isGroup && (
          <Image
            source={getImageSource(item.sender_photo_url, DEFAULT_IMAGES.USER_AVATAR)}
            style={[styles.messageSenderAvatar, { backgroundColor: colors.surface2 }]}
          />
        )}
        <View style={[styles.messageContentContainer, isMine ? { alignItems: 'flex-end' } : { alignItems: 'flex-start' }]}>
          {!isMine && isGroup && (
            <Text style={[styles.messageSenderName, { color: colors.textSecondary }]}>
              {item.sender_name?.split(' ')[0]}
            </Text>
          )}
          {isMedia ? (
            <>
              <View style={[styles.mediaBubble, bubbleShape, { backgroundColor: hasAttachment && item.content ? bubbleColor : colors.surface2 }]}>
                {isGif ? (
                  <TouchableOpacity activeOpacity={0.9} onPress={() => openPhoto(item.content, item)} accessibilityRole="imagebutton" accessibilityLabel="Open GIF">
                    <Image
                      source={{ uri: item.content }}
                      style={[styles.gifContent, { aspectRatio: item.metadata?.image_width && item.metadata?.image_height ? item.metadata.image_width / item.metadata.image_height : 1 }]}
                      resizeMode="contain"
                    />
                  </TouchableOpacity>
                ) : (
                  <>
                    {item.media && renderAttachment(item, item.media)}
                    {!!item.content && (
                      <Text style={[styles.messageText, styles.mediaCaption, { color: textColor }]}>
                        {item.content}
                      </Text>
                    )}
                  </>
                )}
              </View>
              {footer(true)}
            </>
          ) : (
            <View style={[styles.messageBubble, bubbleShape, { backgroundColor: bubbleColor }]}>
              {isMissingAttachment && (
                <Text style={[styles.attachmentMissing, { color: textColor }]}>Attachment unavailable</Text>
              )}
              {!!item.content && (
                <Text style={[styles.messageText, { color: textColor }]}>
                  {item.content}
                </Text>
              )}
              {footer(false)}
            </View>
          )}
        </View>
      </View>
    );
  };

  const firstName = participantName?.split(' ')[0];
  const inputPlaceholder = isGroup ? 'Message the group' : firstName ? `Message ${firstName}` : 'Message';

  return (
    <ScreenLayout>
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={[styles.roundButton, styles.headerButton, { backgroundColor: colors.surface }]}
          accessibilityRole="button"
          accessibilityLabel="Back to chats"
        >
          <ChevronLeft color={colors.text} size={24} strokeWidth={2.6} />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.headerInfo}
          onPress={handleViewProfile}
          accessibilityRole="button"
          accessibilityLabel={`View ${participantName}'s profile`}
        >
          <View style={styles.avatarContainer}>
            {type === 'group' && avatarUrls && avatarUrls.length > 0 ? (
              <GroupGridPhoto
                photos={avatarUrls}
                style={[styles.avatar, { backgroundColor: colors.surface2 }]}
              />
            ) : (
              <Image source={getImageSource(participantPhoto, DEFAULT_IMAGES.USER_AVATAR)} style={[styles.avatar, { backgroundColor: colors.surface2 }]} />
            )}
            {presence?.online && (
              <View style={[styles.onlineBadge, { backgroundColor: colors.online, borderColor: colors.background }]} />
            )}
          </View>
          <View style={styles.headerText}>
            <View style={styles.headerNameRow}>
              <Text style={[styles.headerName, { color: colors.text }]} numberOfLines={1}>{participantName}</Text>
              {!!isVerified && (
                <CheckCircle2 size={16} color={colors.white} fill={VERIFIED_BLUE} style={styles.verifiedIcon} accessibilityLabel="Verified" />
              )}
            </View>
            {otherUserTyping === 'typing' ? (
              <Text style={[styles.typingText, { color: colors.textSecondary }]}>typing...</Text>
            ) : activity ? (
              <Text style={[styles.activityText, { color: presence?.online ? colors.online : colors.textSecondary }]}>{activity}</Text>
            ) : null}
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.roundButton, styles.headerButton, { backgroundColor: colors.surface }]}
          onPress={handleMore}
          accessibilityRole="button"
          accessibilityLabel="More options"
        >
          <MoreHorizontal color={colors.text} size={20} />
        </TouchableOpacity>
      </View>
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
            placeholder={inputPlaceholder}
            inputText={inputText}
            handleInputChange={handleInputChange}
            handleSend={handleSend}
            handleToggleGifs={handleToggleGifs}
            handleAttach={handleAttach}
            isAttaching={isAttaching}
            photosLocked={photos.locked}
            explainPhotos={photos.explain}
          />
        )}

        {photos.plans}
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
          accessibilityRole="button"
          accessibilityLabel="Close menu"
        >
          <View style={[styles.actionSheet, { backgroundColor: colors.surface }]}>
            <View style={[styles.actionSheetHandle, { backgroundColor: colors.surface2 }]} />
            <TouchableOpacity
              style={[styles.actionButton, { borderBottomColor: colors.border }]}
              onPress={handleUnmatch}
              accessibilityRole="button"
            >
              <Text style={[styles.actionButtonText, { color: colors.text }]}>Unmatch</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.actionButton, { borderBottomColor: colors.border }]}
              onPress={handleReport}
              accessibilityRole="button"
            >
              <Text style={[styles.actionButtonText, { color: colors.error }]}>
                {isGroup ? 'Report Group' : 'Report User'}
              </Text>
            </TouchableOpacity>

            {blockedByMe ? (
              <TouchableOpacity
                style={[styles.actionButton, { borderBottomColor: colors.border }]}
                onPress={handleUnblock}
                accessibilityRole="button"
              >
                <Text style={[styles.actionButtonText, { color: colors.text }]}>
                  {isGroup ? 'Unblock Group' : 'Unblock User'}
                </Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={[styles.actionButton, { borderBottomColor: colors.border }]}
                onPress={handleBlock}
                accessibilityRole="button"
              >
                <Text style={[styles.actionButtonText, { color: colors.error }]}>
                  {isGroup ? 'Block Group' : 'Block User'}
                </Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={[styles.actionButton, styles.cancelButton, { backgroundColor: colors.surface2 }]}
              onPress={() => setShowActionSheet(false)}
              accessibilityRole="button"
            >
              <Text style={[styles.cancelButtonText, { color: colors.text }]}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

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

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  roundButton: {
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingTop: 14,
    paddingBottom: 12,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
  },
  headerButton: {
    width: 44,
    height: 44,
  },
  headerInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 44,
  },
  avatarContainer: {
    width: 44,
    height: 44,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  onlineBadge: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 13,
    height: 13,
    borderRadius: 7,
    borderWidth: 3,
  },
  headerText: {
    flex: 1,
    justifyContent: 'center',
    gap: 1,
  },
  headerNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerName: {
    ...font('extrabold', 17),
    flexShrink: 1,
  },
  verifiedIcon: {
    marginLeft: 6,
    flexShrink: 0,
  },
  activityText: {
    ...font('semibold', 12),
  },
  typingText: {
    ...font('semibold', 12),
    fontStyle: 'italic',
  },
  messagesListBase: {
    flex: 1,
  },
  messagesListContent: {
    paddingHorizontal: 12,
    paddingVertical: 16,
    flexGrow: 1,
  },
  messageWrapper: {
    marginVertical: 4,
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
    maxWidth: '76%',
  },
  messageSenderAvatar: {
    width: 28,
    height: 28,
    borderRadius: radius.pill,
    marginRight: 8,
    alignSelf: 'flex-end',
    marginBottom: 2,
  },
  messageSenderName: {
    ...font('semibold', 11),
    marginLeft: 6,
    marginBottom: 3,
  },
  messageBubble: {
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  mediaBubble: {
    overflow: 'hidden',
  },
  myBubble: {
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderBottomLeftRadius: 22,
    borderBottomRightRadius: 6,
  },
  theirBubble: {
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderBottomLeftRadius: 6,
    borderBottomRightRadius: 22,
  },
  messageText: {
    ...font('medium', 15, 21),
  },
  mediaCaption: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    maxWidth: 220,
  },
  attachmentImage: {
    width: 220,
    maxHeight: 320,
  },
  attachmentVideo: {
    borderRadius: 0,
    marginBottom: 0,
  },
  attachmentMissing: {
    ...font('medium', 13),
    fontStyle: 'italic',
    opacity: 0.7,
  },
  gifContent: {
    width: 200,
    height: 200,
  },
  messageFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginTop: 4,
  },
  mediaFooter: {
    marginHorizontal: 4,
  },
  timestamp: {
    ...font('medium', 11),
  },
  myTimestamp: {
    opacity: 0.75,
  },
  loadingFooter: {
    paddingVertical: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusIcon: {
    marginLeft: 4,
  },
  blockedBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
  },
  blockedText: {
    ...font('medium', 13, 18),
    flex: 1,
  },
  unblockButton: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unblockText: {
    ...font('bold', 14),
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 10,
  },
  inputButton: {
    width: 46,
    height: 46,
  },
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
  input: {
    ...font('medium', 15, 20),
    flex: 1,
    minWidth: 0,
    paddingTop: 12,
    paddingBottom: 12,
    maxHeight: 120,
  },
  gifButton: {
    height: 30,
    paddingHorizontal: 8,
    borderWidth: 1.5,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gifButtonText: {
    ...font('extrabold', 11),
  },
  sendButton: {
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 4,
  },
  photosLocked: {
    opacity: 0.45,
  },
  sendButtonDisabled: {
    opacity: 0.45,
    shadowOpacity: 0,
    elevation: 0,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  actionSheet: {
    borderTopLeftRadius: radius.card,
    borderTopRightRadius: radius.card,
    padding: 20,
    paddingBottom: Platform.OS === 'ios' ? 40 : 20,
  },
  actionSheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 20,
  },
  actionButton: {
    paddingVertical: 18,
    borderBottomWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
  },
  actionButtonText: {
    ...font('semibold', 16),
  },
  cancelButton: {
    borderBottomWidth: 0,
    marginTop: 15,
    borderRadius: radius.pill,
  },
  cancelButtonText: {
    ...font('bold', 16),
  },
});
