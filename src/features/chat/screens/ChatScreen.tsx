import React, { useState } from 'react';
import { View, Text, StyleSheet, FlatList, Image, TouchableOpacity } from 'react-native';
import { RefreshControl } from '../../../shared/components/RefreshControl';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { MessageCircle, CheckCircle2 } from 'lucide-react-native';
import { Conversation } from '../../../services/api/chat';
import { useChatStore } from '../../../store/useChatStore';
import { useUserStore } from '../../../store/useUserStore';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../../shared/hooks/useTheme';
import { Colors, font, glass, radius, VERIFIED_BLUE } from '../../../shared/theme/theme';
import { DEFAULT_IMAGES } from '../../../shared/constants/images';
import { getImageSource } from '../../../shared/utils/image';
import { useTabBarSpace } from '../../../app/navigation/FloatingTabBar';
import GroupGridPhoto from '../../dashboard/components/GroupLikeGrid';

// Attachments may have no caption, so the list shows what kind of message it is.
const messagePreview = (message: { type: string; content: string }): string => {
  if (message.type === 'image') return message.content || '📷 Photo';
  if (message.type === 'video') return message.content || '🎥 Video';
  if (message.type === 'gif') return 'GIF';
  return message.content;
};

const CARD_SHADE = ['rgba(0,0,0,0)', 'rgba(0,0,0,0.4)', 'rgba(0,0,0,0.88)'] as const;

export default function ChatScreen() {
  const { colors } = useTheme();
  const navigation = useNavigation<any>();
  const tabBarSpace = useTabBarSpace();
  const {
    conversations,
    newMatches,
    hasMoreMatches,
    likesSummary,
    presence,
    fetchConversations,
    fetchNewMatches,
    isLoading,
  } = useChatStore();
  const { userData } = useUserStore();
  const [refreshing, setRefreshing] = useState(false);

  useFocusEffect(
    React.useCallback(() => {
      fetchConversations();
    }, [])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchConversations();
    setRefreshing(false);
  };

  const renderConversation = ({ item }: { item: Conversation }) => {
    const title = item.title;
    const avatarUrl = item.avatar_url;
    const entity = item.entity;
    const isVerified = entity?.type === 'user' ? !!entity.user?.is_verified : false;
    const isOnline = !!presence[item.id]?.online;
    const isUnread = item.unread_count > 0;
    const isGroupChat = item.type === 'group';
    const isTheirTurn = !!item.last_message && item.last_message.sender_id !== userData?.id && isUnread;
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
                  {isGroupChat && item.last_message.sender_id !== userData?.id && (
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
  };

  const renderNewMatch = ({ item }: { item: Conversation }) => {
    const title = item.title;
    const avatarUrl = item.avatar_url;
    const firstName = title.split(' ')[0];

    return (
      <TouchableOpacity
        style={[styles.matchCard, { backgroundColor: colors.surface2 }]}
        accessibilityRole="button"
        accessibilityLabel={`New match: ${title}`}
        onPress={() => navigation.navigate('ChatDetail', {
          conversationId: item.id,
          participantName: title,
          participantPhoto: avatarUrl,
          participantId: item.entity?.id,
          swiperEntityId: item.swiper_entity_id,
          type: item.type,
          avatarUrls: item.avatar_urls
        })}
      >
        {item.type === 'group' && item.avatar_urls && item.avatar_urls.length > 0 ? (
          <GroupGridPhoto photos={item.avatar_urls} style={StyleSheet.absoluteFill} />
        ) : (
          <Image
            source={getImageSource(avatarUrl, DEFAULT_IMAGES.USER_AVATAR)}
            style={StyleSheet.absoluteFill}
          />
        )}
        <LinearGradient colors={CARD_SHADE} locations={[0, 0.32, 1]} style={styles.matchShade} pointerEvents="none" />
        <Text style={styles.matchName} numberOfLines={1}>{firstName}</Text>
      </TouchableOpacity>
    );
  };

  const ListHeader = () => (
    <View>
      <Text style={[styles.sectionLabel, styles.matchesLabel, { color: colors.textSecondary }]}>New matches</Text>

      <FlatList
        horizontal
        showsHorizontalScrollIndicator={false}
        data={newMatches}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.matchList}
        renderItem={renderNewMatch}
        ListHeaderComponent={() => (
          <TouchableOpacity
            style={[styles.matchCard, styles.likesCard, { backgroundColor: colors.surface, borderColor: colors.amber + '99' }]}
            accessibilityRole="button"
            accessibilityLabel={`Likes, ${likesSummary?.count || 0}`}
            onPress={() => navigation.navigate('Likes')}
          >
            {likesSummary?.last_photo && (
              <Image
                source={getImageSource(likesSummary.last_photo)}
                style={[StyleSheet.absoluteFill, styles.likesPhoto]}
                blurRadius={70}
              />
            )}
            <Text style={[styles.likesCount, { color: colors.amber }]}>{likesSummary?.count || 0}</Text>
            <Text style={[styles.likesLabel, { color: colors.text }]}>Likes</Text>
          </TouchableOpacity>
        )}
        onEndReached={() => {
          if (hasMoreMatches && !isLoading) {
            fetchNewMatches();
          }
        }}
        onEndReachedThreshold={0.5}
      />

      <Text style={[styles.sectionLabel, styles.messagesLabel, { color: colors.textSecondary }]}>Messages</Text>
    </View>
  );

  return (
    // The floating tab bar covers the bottom, and the list leaves room for it.
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: colors.text }]} accessibilityRole="header">Chats</Text>
      </View>

      <FlatList
        data={conversations}
        renderItem={renderConversation}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={ListHeader}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: tabBarSpace },
          conversations.length === 0 && { flexGrow: 1 }
        ]}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
        }
        ListEmptyComponent={
          <View style={styles.centerContainer}>
            {isLoading && conversations.length === 0 ? (
              <View style={styles.skeletonList}>
                {[1, 2, 3].map(i => <ChatSkeleton key={i} colors={colors} />)}
              </View>
            ) : conversations.length === 0 ? (
              <View style={styles.emptyContainer}>
                <View style={[styles.emptyIconContainer, { backgroundColor: colors.surface }]}>
                  <MessageCircle size={44} color={colors.textSecondary} />
                </View>
                <Text style={[styles.emptyTitle, { color: colors.text }]}>No messages yet</Text>
                <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
                  Matches with messages will appear here. Start a conversation with your new matches!
                </Text>
              </View>
            ) : null}
          </View>
        }
      />
    </SafeAreaView>
  );
}

const ChatSkeleton = ({ colors }: { colors: Colors }) => (
  <View style={styles.skeletonItem}>
    <View style={[styles.skeletonAvatar, { backgroundColor: colors.surface }]} />
    <View style={styles.skeletonInfo}>
      <View style={styles.skeletonNameRow}>
        <View style={[styles.skeletonName, { backgroundColor: colors.surface }]} />
        <View style={[styles.skeletonTime, { backgroundColor: colors.surface }]} />
      </View>
      <View style={[styles.skeletonMessage, { backgroundColor: colors.surface, opacity: 0.5 }]} />
    </View>
  </View>
);

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 12,
  },
  headerTitle: {
    ...font('extrabold', 28, 34),
    letterSpacing: -0.5,
  },
  sectionLabel: {
    ...font('bold', 12),
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  matchesLabel: {
    marginHorizontal: 16,
    marginTop: 4,
    marginBottom: 10,
  },
  messagesLabel: {
    marginHorizontal: 12,
    marginTop: 20,
    marginBottom: 6,
  },
  matchList: {
    paddingHorizontal: 16,
    gap: 10,
  },
  matchCard: {
    width: 84,
    height: 116,
    borderRadius: 20,
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  matchShade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '55%',
  },
  matchName: {
    ...font('extrabold', 13),
    color: glass.content,
    marginHorizontal: 8,
    marginBottom: 8,
  },
  likesCard: {
    borderWidth: 1,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  likesPhoto: {
    opacity: 0.35,
  },
  likesCount: {
    ...font('extrabold', 24),
  },
  likesLabel: {
    ...font('bold', 12),
  },
  listContent: {
    paddingHorizontal: 4,
  },
  separator: {
    height: 2,
  },
  chatItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 18,
  },
  avatarContainer: {
    width: 56,
    height: 56,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  onlineBadge: {
    position: 'absolute',
    right: 1,
    bottom: 1,
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 3,
  },
  chatInfo: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  name: {
    ...font('bold', 16),
    flexShrink: 1,
  },
  nameUnread: {
    ...font('extrabold', 16),
  },
  groupTag: {
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: 7,
    paddingVertical: 1,
  },
  groupTagText: {
    ...font('bold', 11),
  },
  time: {
    ...font('medium', 12),
    marginLeft: 'auto',
  },
  timeUnread: {
    ...font('bold', 12),
  },
  messageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  lastMessage: {
    ...font('medium', 14),
    flex: 1,
  },
  lastMessageUnread: {
    ...font('bold', 14),
  },
  senderNamePrefix: {
    ...font('semibold', 14),
  },
  yourTurnBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  yourTurnText: {
    ...font('extrabold', 11),
  },
  unreadBadge: {
    minWidth: 20,
    height: 20,
    paddingHorizontal: 6,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadCount: {
    ...font('extrabold', 11),
  },
  emptyContainer: {
    flex: 1,
    paddingHorizontal: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyIconContainer: {
    width: 96,
    height: 96,
    borderRadius: radius.pill,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  emptyTitle: {
    ...font('extrabold', 22),
    marginBottom: 8,
  },
  emptySubtitle: {
    ...font('medium', 15, 22),
    textAlign: 'center',
    marginBottom: 24,
  },
  skeletonList: {
    paddingHorizontal: 12,
  },
  skeletonItem: {
    flexDirection: 'row',
    paddingVertical: 10,
    alignItems: 'center',
  },
  skeletonAvatar: {
    width: 56,
    height: 56,
    borderRadius: radius.pill,
  },
  skeletonInfo: {
    flex: 1,
    marginLeft: 14,
    justifyContent: 'center',
  },
  skeletonNameRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  skeletonName: {
    width: 120,
    height: 16,
    borderRadius: 6,
  },
  skeletonTime: {
    width: 36,
    height: 12,
    borderRadius: 6,
  },
  skeletonMessage: {
    width: '80%',
    height: 14,
    borderRadius: 6,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
  },
});
