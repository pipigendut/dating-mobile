/** One message in a chat: text, GIF or uploaded photo, with its time and read status. */
import React from 'react';
import { View, Text, TouchableOpacity, Image } from 'react-native';
import { Check, CheckCheck } from 'lucide-react-native';
import type { Message } from '../../../services/api/chat';
import type { MediaResponse } from '../../../services/api/media';
import type { Colors } from '../../../shared/theme/theme';
import { DEFAULT_IMAGES } from '../../../shared/constants/images';
import { getImageSource } from '../../../shared/utils/image';
import { styles } from './MessageBubble.styles';

interface Props {
  item: Message;
  myId: string;
  type?: string;
  colors: Colors;
  openPhoto: (url: string, item: Message) => void;
  onAttachmentError: () => void;
}

export function MessageBubble({ item, myId, type, colors, openPhoto, onAttachmentError }: Props) {
  // An uploaded photo renders inline and opens full screen. (GIFs from the
  // GIF provider are rendered separately.)
  const renderAttachment = (item: Message, media: MediaResponse) => {
    const aspectRatio = media.width && media.height ? media.width / media.height : undefined;
    return (
      <TouchableOpacity activeOpacity={0.9} onPress={() => openPhoto(media.url, item)} accessibilityRole="imagebutton" accessibilityLabel="Open photo">
        <Image
          source={{ uri: media.url }}
          style={[styles.attachmentImage, { aspectRatio: aspectRatio ?? 1, backgroundColor: colors.surface2 }]}
          resizeMode="cover"
          onError={onAttachmentError}
        />
      </TouchableOpacity>
    );
  };

  const isMine = item.sender_id === myId;
  const isGroup = type === 'group';
  const isGif = item.type === 'gif';
  const hasAttachment = item.type === 'image' && !!item.media?.url;
  const isMissingAttachment = item.type === 'image' && !item.media?.url;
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
}
