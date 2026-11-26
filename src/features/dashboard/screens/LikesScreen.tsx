import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, Image, FlatList, TouchableOpacity, Dimensions, ActivityIndicator, RefreshControl } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Star, X, Clock, CheckCircle2, Zap } from 'lucide-react-native';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '../../../shared/components/ui/Button';
import { swipeService, IncomingLikeResponse, SentLikeResponse } from '../../../services/api/swipe';
import { ScreenLayout } from '../../../shared/components/layout/ScreenLayout';
import { ScreenWithHeader } from '../../../shared/components/layout/ScreenWithHeader';
import { spacing } from '../../../shared/theme/theme';
import { useLikesReceived, useLikesSent } from '../hooks/useLikes';
import { useSubscriptionStatus } from '../../../services/api/monetization';
import { SubscriptionModal } from '../../dashboard/components/SubscriptionModal';
import { useTheme } from '../../../shared/hooks/useTheme';
import { DEFAULT_IMAGES } from '../../../shared/constants/images';
import { getImageSource } from '../../../shared/utils/image';
import GroupGridPhoto from '../components/GroupLikeGrid';
import { useUserStore } from '../../../store/useUserStore';
import { useGroupStore } from '../../../store/useGroupStore';
import ExpandedProfileModal from '../components/ExpandedProfileModal';
import { useConfirmBlock } from '../../../shared/hooks/useConfirmBlock';
import { useReportStore } from '../../../store/useReportStore';
import MatchModal from '../components/MatchModal';
import { Profile } from '../../../shared/types/profile';
import { mapEntityToProfile } from '../../../utils/userMapper';
import { useNavigation } from '@react-navigation/native';
import { chatApi } from '../../../services/api/chat';

const { width } = Dimensions.get('window');
const columnWidth = (width - spacing.md * 2 - 16) / 2;

type TabType = 'incoming' | 'sent';

const CountdownTimer = ({ expiresAt, colors }: { expiresAt: string, colors: any }) => {
  const [timeLeft, setTimeLeft] = useState('');

  useEffect(() => {
    const calculateTimeLeft = () => {
      const difference = +new Date(expiresAt) - +new Date();
      if (difference <= 0) return 'Expired';

      const days = Math.floor(difference / (1000 * 60 * 60 * 24));
      const hours = Math.floor((difference / (1000 * 60 * 60)) % 24);
      const minutes = Math.floor((difference / 1000 / 60) % 60);

      if (days > 0) return `${days}d ${hours}h left`;
      if (hours > 0) return `${hours}h ${minutes}m left`;
      return `${minutes}m left`;
    };

    setTimeLeft(calculateTimeLeft());
    const timer = setInterval(() => setTimeLeft(calculateTimeLeft()), 60000);
    return () => clearInterval(timer);
  }, [expiresAt]);

  return (
    <View style={styles.countdownContainer}>
      <Clock size={12} color={timeLeft === 'Expired' ? '#ef4444' : colors.textSecondary} />
      <Text style={[styles.sentTime, { color: timeLeft === 'Expired' ? '#ef4444' : colors.textSecondary, marginLeft: 4 }]}>
        {timeLeft}
      </Text>
    </View>
  );
};

export default function LikesScreen() {
  const { colors, isDark } = useTheme();
  const navigation = useNavigation<any>();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<TabType>('incoming');
  const [refreshing, setRefreshing] = useState(false);

  const { userData } = useUserStore();
  const { group } = useGroupStore();
  const activeEntityId = group?.entity_id || group?.id || userData.entityId;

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

  const incomingData = incomingPayload?.pages.flat().filter(Boolean) || [];
  const sentData = sentPayload?.pages.flat().filter(Boolean) || [];

  // Robust subscription check with multiple fallbacks
  const planName = status?.plan_name?.toLowerCase() || (status as any)?.planName?.toLowerCase() || userData.subscription?.planName?.toLowerCase() || '';
  const isUnlocked = planName === 'premium' || planName === 'ultimate' || !!status?.features?.['see_likes'];

  const displayedIncoming = isUnlocked ? incomingData : incomingData.slice(0, 6);

  const [selectedProfile, setSelectedProfile] = useState<{ profile: Profile; swiperEntityId: string } | null>(null);
  const [isDetailMode, setIsDetailMode] = useState(false);
  const confirmBlock = useConfirmBlock();
  const openReport = useReportStore((state) => state.open);
  const [matchData, setMatchData] = useState<{
    matchedUserPhoto: string;
    matchedUserName: string;
    matchedUserId?: string;
    matchId?: string;
    isGroup?: boolean;
    matchedEntityPhotos?: string[];
  } | null>(null);

  const unlikeMutation = useMutation({
    mutationFn: ({ targetEntityId, swiperEntityId }: { targetEntityId: string, swiperEntityId: string }) =>
      swipeService.unlike({
        swiperEntityId: swiperEntityId,
        targetEntityId: targetEntityId
      }),
    onMutate: async ({ targetEntityId }) => {
      await queryClient.cancelQueries({ queryKey: ['likes', 'sent'] });

      // InfiniteQuery stores data as { pages: SentLikeResponse[][], pageParams: [] }
      const previousData = queryClient.getQueryData(['likes', 'sent']);

      queryClient.setQueryData(['likes', 'sent'], (old: any) => {
        if (!old?.pages) return old;
        return {
          ...old,
          pages: old.pages.map((page: SentLikeResponse[]) =>
            page.filter(like => like.entity.id !== targetEntityId)
          ),
        };
      });

      return { previousData };
    },
    onError: (_err: any, _variables: any, context: any) => {
      if (context?.previousData) {
        queryClient.setQueryData(['likes', 'sent'], context.previousData);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['likes', 'sent'] });
    },
  });

  const swipeMutation = useMutation({
    mutationFn: ({ swipedId, direction, swiperEntityId }: { swipedId: string, direction: 'LIKE' | 'DISLIKE' | 'CRUSH', swiperEntityId: string }) =>
      swipeService.swipe(swiperEntityId, swipedId, direction),
    onSuccess: (data, variables) => {
      // Optimistically decrement crush count when a CRUSH swipe succeeds
      if (variables.direction === 'CRUSH') {
        useUserStore.getState().decrementConsumable('crush', 1);
      }
      queryClient.invalidateQueries({ queryKey: ['likes', 'received'] });

      setIsDetailMode(false);

      if (data.is_match && data.matched_entity) {
        const matchedEntity = data.matched_entity;
        const isGroup = matchedEntity.type === 'group';

        setMatchData({
          matchedUserPhoto: matchedEntity.user?.main_photo || '',
          matchedUserName: isGroup ? matchedEntity.group?.name || 'Someone' : matchedEntity.user?.full_name || 'Someone',
          matchedUserId: matchedEntity.id,
          matchId: data.match_id,
          isGroup: isGroup,
          matchedEntityPhotos: matchedEntity.group?.main_photos
        });
      }

      queryClient.invalidateQueries({ queryKey: ['likes'] });
      queryClient.invalidateQueries({ queryKey: ['swipe', 'candidates'] });
    },
  });

  const handleAction = (direction: 'LIKE' | 'DISLIKE' | 'CRUSH') => {
    if (selectedProfile) {
      swipeMutation.mutate({ swipedId: selectedProfile.profile.id, direction, swiperEntityId: selectedProfile.swiperEntityId });
    }
  };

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
    if (!item || !item.entity) return null;
    const profile = mapEntityToProfile(item.entity, {
      latitude: userData.latitude || 0,
      longitude: userData.longitude || 0
    });

    return (
      <TouchableOpacity
        style={[styles.likeCard, { backgroundColor: colors.border }]}
        onPress={() => {
          if (isUnlocked && profile) {
            setSelectedProfile({ profile, swiperEntityId: item.target_entity_id });
            setIsDetailMode(true);
          } else {
            setShowSubscription(true);
          }
        }}
        activeOpacity={isUnlocked ? 0.7 : 1}
      >
        {profile?.type === 'group' && profile?.members ? (
          <GroupGridPhoto
            members={profile.members}
            style={styles.likePhoto}
            blurRadius={isUnlocked ? 0 : 50}
          />
        ) : (
          <Image
            source={getImageSource(profile?.photos?.[0], DEFAULT_IMAGES.USER_AVATAR)}
            style={styles.likePhoto}
            blurRadius={isUnlocked ? 0 : 50}
          />
        )}
        <View style={styles.overlay} />

        {item.is_crush && (
          <View style={styles.crushBadge}>
            <Star size={12} color="white" fill="white" />
            <Text style={styles.crushText}>Crush</Text>
          </View>
        )}
        {item.is_boosted && (
          <View style={styles.boostBadge}>
            <Zap size={14} color="#a855f7" fill="#a855f7" />
          </View>
        )}
      </TouchableOpacity>
    );
  };

  const renderSentItem = ({ item }: { item: SentLikeResponse }) => {
    if (!item || !item.entity) return null;
    const profile = mapEntityToProfile(item.entity, {
      latitude: userData.latitude || 0,
      longitude: userData.longitude || 0
    });
    return (
      <View style={[styles.sentItemCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        {profile?.type === 'group' && profile?.members ? (
          <GroupGridPhoto
            members={profile.members}
            style={[styles.sentPhoto, { backgroundColor: colors.border }]}
          />
        ) : (
          <Image
            source={getImageSource(profile?.photos?.[0], DEFAULT_IMAGES.USER_AVATAR)}
            style={[styles.sentPhoto, { backgroundColor: colors.border }]}
          />
        )}
        <View style={styles.sentInfo}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={[styles.sentName, { color: colors.text }]} numberOfLines={1}>
              {profile?.name}, {profile?.age || ''}
            </Text>
            {!!(profile?.verified) && (
              <CheckCircle2 size={16} color="#3b82f6" fill="#e8e8e8ff" style={{ marginLeft: 4 }} />
            )}
            {item.is_crush && (
              <View style={[styles.crushBadgeSmall, { backgroundColor: colors.primary, marginLeft: 8 }]}>
                <Star size={10} color="white" fill="white" />
                <Text style={styles.crushTextSmall}>Crush</Text>
              </View>
            )}
          </View>
          <CountdownTimer expiresAt={item.expires_at} colors={colors} />
        </View>
        <TouchableOpacity
          style={[styles.unlikeButton, { backgroundColor: isDark ? 'rgba(239, 68, 68, 0.1)' : '#fff1f2' }]}
          onPress={() => profile && unlikeMutation.mutate({ targetEntityId: profile.id, swiperEntityId: item.swiper_entity_id })}
          disabled={unlikeMutation.isPending}
        >
          <X size={20} color={colors.primary} />
        </TouchableOpacity>
      </View>
    );
  };

  const isLoading = activeTab === 'incoming' ? isLoadingIncoming : isLoadingSent;

  return (
    <ScreenLayout>
      <ScreenWithHeader>
        <View style={[styles.tabBar, { backgroundColor: colors.surface }]}>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'incoming' && styles.activeTab]}
            onPress={() => setActiveTab('incoming')}
          >
            <Text style={[
              styles.tabText,
              { color: activeTab === 'incoming' ? colors.primary : colors.textSecondary }
            ]}>Likes You</Text>
            {activeTab === 'incoming' && <View style={[styles.activeIndicator, { backgroundColor: colors.primary }]} />}
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'sent' && styles.activeTab]}
            onPress={() => setActiveTab('sent')}
          >
            <Text style={[
              styles.tabText,
              { color: activeTab === 'sent' ? colors.primary : colors.textSecondary }
            ]}>Likes Sent</Text>
            {activeTab === 'sent' && <View style={[styles.activeIndicator, { backgroundColor: colors.primary }]} />}
          </TouchableOpacity>
        </View>
      </ScreenWithHeader>

      {isLoading && !refreshing ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : activeTab === 'incoming' ? (
        <FlatList
          key="likes-you-list"
          data={displayedIncoming}
          renderItem={renderIncomingItem}
          keyExtractor={(item) => item.entity.id}
          numColumns={2}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
          }
          contentContainerStyle={styles.listContent}
          onEndReached={() => {
            if (hasNextIncoming && !isFetchingNextPageIncoming) {
              fetchNextIncoming();
            }
          }}
          onEndReachedThreshold={0.5}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={[styles.emptyTitle, { color: colors.text }]}>Nothing to see yet</Text>
              <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>When people like you, they’ll appear here.</Text>
            </View>
          }
          ListFooterComponent={
            <View>
              {isFetchingNextPageIncoming && (
                <ActivityIndicator size="small" color={colors.primary} style={{ marginVertical: 10 }} />
              )}
              {/* Spacer for floating banner */}
              <View style={{ height: 100 }} />
            </View>
          }
        />
      ) : (
        <FlatList
          key="likes-sent-list"
          data={sentData}
          renderItem={renderSentItem}
          keyExtractor={(item) => item.entity.id}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
          }
          contentContainerStyle={styles.listContent}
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
          ListFooterComponent={
            isFetchingNextPageSent ? (
              <ActivityIndicator size="small" color={colors.primary} style={{ marginVertical: 10 }} />
            ) : null
          }
        />
      )}

      {activeTab === 'incoming' && !isUnlocked && (
        <View style={styles.floatingPremiumBanner}>
          <TouchableOpacity
            activeOpacity={0.9}
            onPress={() => setShowSubscription(true)}
            style={styles.floatingPremiumTouchable}
          >
            <LinearGradient
              colors={[colors.primary, '#db2777']}
              style={styles.premiumCardFloating}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
            >
              <View style={styles.floatingPremiumContent}>
                <View>
                  <Text style={[styles.premiumTitleSmall, { color: 'white' }]}>Premium</Text>
                  <Text style={[styles.premiumSubtitleSmall, { color: 'rgba(255,255,255,0.9)' }]}>
                    See who likes you
                  </Text>
                </View>
                <View style={styles.premiumBadgeSmall}>
                  <Text style={{ color: 'white', fontSize: 12, fontWeight: 'bold' }}>X4</Text>
                </View>
              </View>
            </LinearGradient>
          </TouchableOpacity>
        </View>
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
          onDislike={() => handleAction('DISLIKE')}
          onCrush={() => handleAction('CRUSH')}
          showActions={true}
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
        onSendMessage={async () => {
          const mData = matchData;
          setMatchData(null);
          if (!mData?.matchId) return;
          try {
            const res = await chatApi.getConversationByMatch(mData.matchId);
            const conv = (res as any).data || res;
            navigation.navigate('ChatDetail', {
              conversationId: conv.id,
              participantName: mData.matchedUserName,
              participantPhoto: mData.matchedUserPhoto,
              participantId: mData.matchedUserId,
              isVerified: false,
              swiperEntityId: conv.swiper_entity_id,
              type: conv.type,
              avatarUrls: conv.avatar_urls
            });
          } catch (e) {
            console.error('Failed to open chat after match', e);
          }
        }}
      />
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  tab: {
    paddingVertical: 9,
    marginRight: spacing.lg,
    position: 'relative',
  },
  activeTab: {},
  tabText: {
    fontSize: 16,
    fontWeight: '600',
  },
  activeIndicator: {
    position: 'absolute',
    bottom: -1,
    left: 0,
    right: 0,
    height: 3,
    borderRadius: 3,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    padding: spacing.md,
    paddingBottom: spacing.xl,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 100,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: spacing.xs,
  },
  emptySubtitle: {
    fontSize: 16,
    textAlign: 'center',
    paddingHorizontal: spacing.xl,
  },
  likeCard: {
    width: columnWidth,
    aspectRatio: 3 / 4,
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: spacing.sm,
    marginHorizontal: 4,
  },
  likePhoto: {
    width: '100%',
    height: '100%',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.1)',
  },
  crushBadge: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#3b82f6',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 12,
    gap: 4,
  },
  crushBadgeSmall: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    gap: 2,
  },
  crushText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: 'white',
  },
  crushTextSmall: {
    fontSize: 9,
    fontWeight: 'bold',
    color: 'white',
  },
  boostBadge: {
    position: 'absolute',
    bottom: spacing.sm,
    left: spacing.sm,
    backgroundColor: 'rgba(0,0,0,0.5)',
    padding: 6,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  sentItemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    padding: spacing.sm + spacing.xs,
    marginBottom: spacing.md,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  sentPhoto: {
    width: 60,
    height: 60,
    borderRadius: 30,
  },
  sentInfo: {
    flex: 1,
    marginLeft: spacing.md,
  },
  sentName: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  sentTime: {
    fontSize: 14,
  },
  countdownContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  unlikeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#fff1f2',
    justifyContent: 'center',
    alignItems: 'center',
  },
  premiumFooter: {
    marginTop: spacing.md,
  },
  premiumCardContainer: {
    marginVertical: spacing.md,
    position: 'relative',
  },
  premiumCard: {
    height: 80,
    borderRadius: 24,
    padding: spacing.lg,
    justifyContent: 'center',
  },
  premiumBadge: {
    position: 'absolute',
    top: 15,
    right: 15,
    width: 40,
    height: 40,
    backgroundColor: 'rgba(0,0,0,0.8)',
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  premiumTitle: {
    fontSize: 22,
    fontWeight: 'bold',
  },
  premiumSubtitle: {
    fontSize: 16,
  },
  ctaSection: {
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  ctaTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: spacing.sm,
  },
  ctaSubtitle: {
    fontSize: 15,
    textAlign: 'center',
    marginBottom: spacing.lg,
  },
  ctaButton: {
    width: '100%',
    borderRadius: 30,
  },
  floatingPremiumBanner: {
    position: 'absolute',
    bottom: spacing.sm,
    left: spacing.md,
    right: spacing.md,
    zIndex: 100,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 10,
  },
  floatingPremiumTouchable: {
    borderRadius: 20,
    overflow: 'hidden',
  },
  premiumCardFloating: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  floatingPremiumContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  premiumTitleSmall: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  premiumSubtitleSmall: {
    fontSize: 14,
  },
  premiumBadgeSmall: {
    width: 32,
    height: 32,
    backgroundColor: 'rgba(0,0,0,0.3)',
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
