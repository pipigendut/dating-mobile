import React, { useState } from 'react';
import { View, Text, FlatList } from 'react-native';
import { RefreshControl } from '../../../shared/components/RefreshControl';
import { useFocusEffect } from '@react-navigation/native';
import { MessageCircle } from 'lucide-react-native';
import { Conversation } from '../../../services/api/chat';
import { useChatStore } from '../../../store/useChatStore';
import { useUserStore } from '../../../store/useUserStore';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../../shared/hooks/useTheme';
import { useTabBarSpace } from '../../../app/navigation/FloatingTabBar';
import { ConversationRow } from '../components/ConversationRow';
import { NewMatchesSection } from '../components/NewMatchesSection';
import { ChatSkeleton } from '../components/ChatSkeleton';
import { styles } from './ChatScreen.styles';

export default function ChatScreen() {
  const { colors } = useTheme();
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

  const renderConversation = ({ item }: { item: Conversation }) => (
    <ConversationRow item={item} isOnline={!!presence[item.id]?.online} myId={userData?.id} colors={colors} />
  );

  const ListHeader = () => (
    <NewMatchesSection
      colors={colors}
      newMatches={newMatches}
      likesSummary={likesSummary}
      hasMoreMatches={hasMoreMatches}
      isLoading={isLoading}
      fetchNewMatches={fetchNewMatches}
    />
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
