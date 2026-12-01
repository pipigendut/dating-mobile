import React, { useState, useCallback } from 'react';
import { View, Text, FlatList, ActivityIndicator, StatusBar, useWindowDimensions } from 'react-native';
import { RefreshControl } from '../../../shared/components/RefreshControl';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQueryClient } from '@tanstack/react-query';
import { IncomingLikeResponse, SentLikeResponse } from '../../../services/api/swipe';
import { useLikesReceived, useLikesSent } from '../hooks/useLikes';
import { useLikeActions } from '../hooks/useLikeActions';
import { useSubscriptionStatus } from '../../../services/api/monetization';
import { SubscriptionModal } from '../../dashboard/components/SubscriptionModal';
import { useTheme } from '../../../shared/hooks/useTheme';
import { useUserStore } from '../../../store/useUserStore';
import ExpandedProfileModal from '../components/ExpandedProfileModal';
import MatchModal from '../components/MatchModal';
import { useNavigation } from '@react-navigation/native';
import { useChatStore } from '../../../store/useChatStore';
import { useTabBarSpace } from '../../../app/navigation/FloatingTabBar';
import HiddenFromSwipe from '../components/HiddenFromSwipe';
import { IncomingLikeTile } from '../components/likes/IncomingLikeTile';
import { SentLikeCard } from '../components/likes/SentLikeCard';
import { LikesHeader, TabType } from '../components/likes/LikesHeader';
import { PremiumLikesCard } from '../components/likes/PremiumLikesCard';
import { GUTTER, styles } from './LikesScreen.styles';

/** items without the gaps and repeats paging can leave, in order. */
function uniqueById<T extends { id: string }>(items: (T | null | undefined)[]): T[] {
  const seen = new Set<string>();
  return items.filter((item): item is T => !!item && !seen.has(item.id) && !!seen.add(item.id));
}

/** Likes for people in Swipe; a card to turn it on for those hidden from it. */
export default function LikesScreen() {
  const hidden = useUserStore((s) => s.userData.showInSwipe === false);
  return hidden ? <HiddenFromSwipe title="Likes" /> : <Likes />;
}

function Likes() {
  const { colors, isDark } = useTheme();
  const tabBarSpace = useTabBarSpace();
  const { width } = useWindowDimensions();
  const tileWidth = (width - GUTTER * 3) / 2;
  const likesCount = useChatStore((s) => s.likesSummary?.count ?? 0);
  const navigation = useNavigation<any>();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<TabType>('incoming');
  const [refreshing, setRefreshing] = useState(false);

  const { userData } = useUserStore();

  const {
    data: incomingPayload,
    isLoading: isLoadingIncoming,
    isFetchingNextPage: isFetchingNextPageIncoming,
    fetchNextPage: fetchNextIncoming,
    hasNextPage: hasNextIncoming,
    refetch: refetchIncoming
  } = useLikesReceived();

  const {
    data: sentPayload,
    isLoading: isLoadingSent,
    isFetchingNextPage: isFetchingNextPageSent,
    fetchNextPage: fetchNextSent,
    hasNextPage: hasNextSent,
    refetch: refetchSent
  } = useLikesSent();

  const { data: status } = useSubscriptionStatus();
  const [showSubscription, setShowSubscription] = useState(false);

  // Pages are by offset, newest first: a like that arrives while scrolling
  // shifts the next page by one, so a like can come twice. Each shows once.
  const incomingData = uniqueById(incomingPayload?.pages.flat() ?? []);
  const sentData = uniqueById(sentPayload?.pages.flat() ?? []);

  // Who liked you is a plan feature (admins choose which plans have it).
  const isUnlocked = !!status?.features?.['see_likes'];

  const displayedIncoming = isUnlocked ? incomingData : incomingData.slice(0, 6);

  const {
    selectedProfile,
    setSelectedProfile,
    isDetailMode,
    setIsDetailMode,
    confirmBlock,
    openReport,
    matchData,
    setMatchData,
    unlikeMutation,
    handleAction,
    sendMessageToMatch,
  } = useLikeActions(queryClient, navigation);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      if (activeTab === 'incoming') {
        await refetchIncoming();
      } else {
        await refetchSent();
      }
    } finally {
      setRefreshing(false);
    }
  }, [activeTab, refetchIncoming, refetchSent]);

  const renderIncomingItem = ({ item }: { item: IncomingLikeResponse }) => {
    if (!item) return null;
    return (
      <IncomingLikeTile
        item={item}
        tileWidth={tileWidth}
        onUpgrade={() => setShowSubscription(true)}
        onOpen={(profile) => {
          setSelectedProfile({ profile, swiperEntityId: item.target_entity_id });
          setIsDetailMode(true);
        }}
      />
    );
  };

  const renderSentItem = ({ item }: { item: SentLikeResponse }) => {
    if (!item || !item.entity) return null;
    return (
      <SentLikeCard
        item={item}
        onOpen={(profile) => {
          setSelectedProfile({ profile, swiperEntityId: item.swiper_entity_id, sent: true });
          setIsDetailMode(true);
        }}
        onUnlike={(targetEntityId) => unlikeMutation.mutate({ targetEntityId, swiperEntityId: item.swiper_entity_id })}
        unlikePending={unlikeMutation.isPending}
      />
    );
  };

  const isLoading = activeTab === 'incoming' ? isLoadingIncoming : isLoadingSent;

  const premiumCard = <PremiumLikesCard onUpgrade={() => setShowSubscription(true)} />;

  const listFooter = (fetching: boolean) => (
    <View style={{ height: tabBarSpace }}>
      {fetching && <ActivityIndicator size="small" color={colors.primary} style={styles.footerSpinner} />}
    </View>
  );

  return (
    <SafeAreaView edges={['top']} style={[styles.screen, { backgroundColor: colors.background }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={colors.background} />
      <LikesHeader likesCount={likesCount} activeTab={activeTab} onSelectTab={setActiveTab} />

      {isLoading && !refreshing ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : activeTab === 'incoming' ? (
        <FlatList
          key="likes-you-list"
          data={displayedIncoming}
          renderItem={renderIncomingItem}
          // A locked like has no entity: who sent it stays on the server.
          keyExtractor={(item) => item.id}
          numColumns={2}
          columnWrapperStyle={styles.gridRow}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
          }
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          onEndReached={() => {
            if (hasNextIncoming && !isFetchingNextPageIncoming) {
              fetchNextIncoming();
            }
          }}
          onEndReachedThreshold={0.5}
          ListHeaderComponent={isUnlocked ? null : premiumCard}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={[styles.emptyTitle, { color: colors.text }]}>Nothing to see yet</Text>
              <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>When people like you, they’ll appear here.</Text>
            </View>
          }
          ListFooterComponent={listFooter(isFetchingNextPageIncoming)}
        />
      ) : (
        <FlatList
          key="likes-sent-list"
          data={sentData}
          renderItem={renderSentItem}
          keyExtractor={(item) => item.id}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
          }
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          onEndReached={() => {
            if (hasNextSent && !isFetchingNextPageSent) {
              fetchNextSent();
            }
          }}
          onEndReachedThreshold={0.5}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={[styles.emptyTitle, { color: colors.text }]}>Nothing to see yet</Text>
              <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>You haven’t liked anyone yet. Start swiping!</Text>
            </View>
          }
          ListFooterComponent={listFooter(isFetchingNextPageSent)}
        />
      )}

      <SubscriptionModal
        isVisible={showSubscription}
        onClose={() => setShowSubscription(false)}
        initialPlanId="premium"
      />
      {isDetailMode && selectedProfile && (
        <ExpandedProfileModal
          profile={selectedProfile.profile}
          onClose={() => setIsDetailMode(false)}
          onLike={() => handleAction('LIKE')}
          onPass={() => handleAction('PASS')}
          onCrush={() => handleAction('CRUSH')}
          showActions={!selectedProfile.sent}
          onBlock={() => confirmBlock(selectedProfile.profile, () => setIsDetailMode(false))}
          onReport={() =>
            openReport({
              entityId: selectedProfile.profile.id,
              name: selectedProfile.profile.name,
              isGroup: selectedProfile.profile.type === 'group',
              onBlocked: () => setIsDetailMode(false),
            })
          }
        />
      )}
      <MatchModal
        isVisible={!!matchData}
        onClose={() => setMatchData(null)}
        userPhoto={(userData.photos?.find(p => p.isMain) || userData.photos?.[0])?.url || ''}
        matchedUserPhoto={matchData?.matchedUserPhoto || ''}
        matchedUserName={matchData?.matchedUserName || ''}
        isGroup={matchData?.isGroup}
        matchedEntityPhotos={matchData?.matchedEntityPhotos}
        onSendMessage={sendMessageToMatch}
      />
    </SafeAreaView>
  );
}
