/** One conversation in the chat list: avatar with presence, name, time, last message and unread count. */
import React from 'react';
import { View, Text, Image, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { CheckCircle2 } from 'lucide-react-native';
import { Conversation } from '../../../services/api/chat';
import { Colors, VERIFIED_BLUE } from '../../../shared/theme/theme';
import { DEFAULT_IMAGES } from '../../../shared/constants/images';
import { getImageSource } from '../../../shared/utils/image';
import GroupGridPhoto from '../../dashboard/components/GroupLikeGrid';
import { styles } from './ConversationRow.styles';

// Attachments may have no caption, so the list shows what kind of message it is.
const messagePreview = (message: { type: string; content: string }): string => {
  if (message.type === 'image') return message.content || '📷 Photo';
  if (message.type === 'gif') return 'GIF';
  return message.content;
};

interface Props {
  item: Conversation;
  isOnline: boolean;
  myId?: string;
  colors: Colors;
}

export function ConversationRow({ item, isOnline, myId, colors }: Props) {
  const navigation = useNavigation<any>();
  const title = item.title;
  const avatarUrl = item.avatar_url;
  const entity = item.entity;
  const isVerified = entity?.type === 'user' ? !!entity.user?.is_verified : false;
  const isUnread = item.unread_count > 0;
  const isGroupChat = item.type === 'group';
  const isTheirTurn = !!item.last_message && item.last_message.sender_id !== myId && isUnread;
  const rowBackground = isUnread ? colors.surface : colors.background;

  return (
    <TouchableOpacity
      style={[styles.chatItem, isUnread && { backgroundColor: colors.surface }]}
      accessibilityRole="button"
      accessibilityLabel={`Chat with ${title}${isUnread ? `, ${item.unread_count} unread` : ''}`}
      onPress={() => navigation.navigate('ChatDetail', {
        conversationId: item.id,
        participantName: title,
        participantPhoto: avatarUrl,
        isVerified,
        participantId: entity?.id,
        swiperEntityId: item.swiper_entity_id,
        type: item.type,
        avatarUrls: item.avatar_urls
      })}
    >
      <View style={styles.avatarContainer}>
        {isGroupChat && item.avatar_urls && item.avatar_urls.length > 0 ? (
          <GroupGridPhoto
            photos={item.avatar_urls}
            style={[styles.avatar, { backgroundColor: colors.surface2 }]}
          />
        ) : (
          <Image source={getImageSource(avatarUrl, DEFAULT_IMAGES.USER_AVATAR)} style={[styles.avatar, { backgroundColor: colors.surface2 }]} />
        )}
        {isOnline && (
          <View style={[styles.onlineBadge, { backgroundColor: colors.online, borderColor: rowBackground }]} />
        )}
      </View>

      <View style={styles.chatInfo}>
        <View style={styles.nameRow}>
          <Text
            style={[styles.name, { color: colors.text }, isUnread && styles.nameUnread]}
            numberOfLines={1}
          >
            {title}
          </Text>
          {isVerified && (
            <CheckCircle2 size={16} color={colors.white} fill={VERIFIED_BLUE} accessibilityLabel="Verified" />
          )}
          {isGroupChat && (
            <View style={[styles.groupTag, { borderColor: colors.border }]}>
              <Text style={[styles.groupTagText, { color: colors.textSecondary }]}>Group</Text>
            </View>
          )}
          <Text
            style={[
              styles.time,
              { color: colors.textSecondary },
              isUnread && [styles.timeUnread, { color: colors.primaryText }],
            ]}
          >
            {item.last_message ? new Date(item.last_message.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
          </Text>
        </View>

        <View style={styles.messageRow}>
          {isTheirTurn && (
            <View style={[styles.yourTurnBadge, { backgroundColor: colors.amber + '24' }]}>
              <Text style={[styles.yourTurnText, { color: colors.amber }]}>Your turn</Text>
            </View>
          )}
          <Text
            style={[
              styles.lastMessage,
              { color: colors.textSecondary },
              isUnread && [styles.lastMessageUnread, { color: colors.text }],
            ]}
            numberOfLines={1}
          >
            {item.last_message ? (
              <>
                {isGroupChat && item.last_message.sender_id !== myId && (
                  <Text style={[styles.senderNamePrefix, { color: colors.text }]}>
                    {item.last_message.sender_name?.split(' ')[0]}:{' '}
                  </Text>
                )}
                {messagePreview(item.last_message)}
              </>
            ) : 'No messages yet'}
          </Text>
          {isUnread && (
            <View style={[styles.unreadBadge, { backgroundColor: colors.primary }]}>
              <Text style={[styles.unreadCount, { color: colors.white }]}>{item.unread_count}</Text>
            </View>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
}
