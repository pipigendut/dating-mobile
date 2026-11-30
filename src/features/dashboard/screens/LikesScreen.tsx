import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, Image, FlatList, TouchableOpacity, ActivityIndicator, StatusBar, useWindowDimensions } from 'react-native';
import { RefreshControl } from '../../../shared/components/RefreshControl';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Star, X, Clock, CheckCircle2, Zap, Crown, Lock } from 'lucide-react-native';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { swipeService, IncomingLikeResponse, SentLikeResponse } from '../../../services/api/swipe';
import { Colors, font, glass, radius } from '../../../shared/theme/theme';
import { useLikesReceived, useLikesSent } from '../hooks/useLikes';
import { useSubscriptionStatus } from '../../../services/api/monetization';
import { SubscriptionModal } from '../../dashboard/components/SubscriptionModal';
import { useTheme } from '../../../shared/hooks/useTheme';
import { DEFAULT_IMAGES } from '../../../shared/constants/images';
import { getImageSource } from '../../../shared/utils/image';
import GroupGridPhoto from '../components/GroupLikeGrid';
import { placeOfGroup } from '../components/groupFacts';
import { useUserStore } from '../../../store/useUserStore';
import ExpandedProfileModal from '../components/ExpandedProfileModal';
import { useConfirmBlock } from '../../../shared/hooks/useConfirmBlock';
import { useReportStore } from '../../../store/useReportStore';
import MatchModal from '../components/MatchModal';
import { Profile } from '../../../shared/types/profile';
import { mapEntityToProfile } from '../../../utils/userMapper';
import { useNavigation } from '@react-navigation/native';
import { chatApi } from '../../../services/api/chat';
import { useChatStore } from '../../../store/useChatStore';
import { useTabBarSpace, useHideTabBar } from '../../../app/navigation/FloatingTabBar';
import HiddenFromSwipe from '../components/HiddenFromSwipe';

const GUTTER = 10;
const TILE_HEIGHT = 250;
/** The boost badge sits on a photo, so it keeps the bright amber in both themes. */
const BOOST_ON_PHOTO = '#FCD34D';

type TabType = 'incoming' | 'sent';

const CountdownTimer = ({ expiresAt, colors }: { expiresAt: string, colors: Colors }) => {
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

  const color = timeLeft === 'Expired' ? colors.error : colors.textSecondary;
  return (
    <View style={styles.countdownContainer}>
      <Clock size={12} color={color} />
      <Text style={[styles.sentTime, { color }]}>{timeLeft}</Text>
    </View>
  );
};

/** items without the gaps and repeats paging can leave, in order. */
function uniqueById<T extends { id: string }>(items: (T | null | undefined)[]): T[] {
  const seen = new Set<string>();
  return items.filter((item): item is T => !!item && !seen.has(item.id) && !!seen.add(item.id));
}

/**
 * Who liked you, blurred by the server (a few pixels each): one photo, or a
 * group's members side by side. Scaled up and softened again here.
 */
function BlurredPhotos({ photos }: { photos: string[] }) {
  const shown = photos.filter(Boolean);
  if (shown.length === 0) return null;
  if (shown.length === 1) {
    return <Image source={{ uri: shown[0] }} style={StyleSheet.absoluteFill} blurRadius={12} />;
  }
  const rows = shown.length <= 2 ? [shown] : [shown.slice(0, 2), shown.slice(2, 4)];
  return (
    <View style={[StyleSheet.absoluteFill, styles.blurredGrid]}>
      {rows.map((row, r) => (
        <View key={r} style={styles.blurredRow}>
          {row.map((uri, i) => (
            <Image key={i} source={{ uri }} style={styles.blurredCell} blurRadius={12} />
          ))}
        </View>
      ))}
    </View>
  );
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

  // The profile open in full. One that liked you can be answered with a like
  // or a pass; one you already liked (sent) only opens to look at.
  const [selectedProfile, setSelectedProfile] = useState<{ profile: Profile; swiperEntityId: string; sent?: boolean } | null>(null);
  const [isDetailMode, setIsDetailMode] = useState(false);
  useHideTabBar(isDetailMode);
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
    mutationFn: ({ swipedId, direction, swiperEntityId }: { swipedId: string, direction: 'LIKE' | 'PASS' | 'CRUSH', swiperEntityId: string }) =>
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

  const handleAction = (direction: 'LIKE' | 'PASS' | 'CRUSH') => {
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

  const badges = (item: IncomingLikeResponse) => (
    <>
      {item.is_crush && (
        <View style={[styles.crushChip, { backgroundColor: colors.crush }]}>
          <Star size={12} color="#FFFFFF" fill="#FFFFFF" />
          <Text style={styles.crushChipText}>Crush</Text>
        </View>
      )}
      {item.is_boosted && (
        <View style={styles.boostBadge}>
          <Zap size={14} color={BOOST_ON_PHOTO} fill={BOOST_ON_PHOTO} />
        </View>
      )}
    </>
  );

  const renderIncomingItem = ({ item }: { item: IncomingLikeResponse }) => {
    if (!item) return null;

    // Without see_likes the server leaves out who it is: its blurred photos.
    if (!('entity' in item)) {
      return (
        <TouchableOpacity
          style={[styles.tile, { width: tileWidth, backgroundColor: colors.surface2 }]}
          onPress={() => setShowSubscription(true)}
          activeOpacity={1}
          accessibilityRole="button"
          accessibilityLabel={`Someone liked you${item.is_crush ? ' with a crush' : ''}. Upgrade to see who`}
        >
          <BlurredPhotos photos={item.blurred_photos} />
          <View style={styles.lockOverlay} pointerEvents="none">
            <Lock size={26} color={glass.content} />
            <Text style={styles.lockText}>Liked you</Text>
          </View>
          {badges(item)}
        </TouchableOpacity>
      );
    }

    const profile = mapEntityToProfile(item.entity);
    if (!profile) return null;
    const name = profile.age > 0 ? `${profile.name}, ${profile.age}` : profile.name;
    const place = placeOfGroup(profile);

    return (
      <TouchableOpacity
        style={[styles.tile, { width: tileWidth, backgroundColor: colors.surface2 }]}
        onPress={() => {
          setSelectedProfile({ profile, swiperEntityId: item.target_entity_id });
          setIsDetailMode(true);
        }}
        activeOpacity={0.85}
        accessibilityRole="button"
        accessibilityLabel={`${name}${item.is_crush ? ', sent you a crush' : ''}. Open profile`}
      >
        {profile.type === 'group' && profile.members ? (
          <GroupGridPhoto members={profile.members} style={StyleSheet.absoluteFill} />
        ) : (
          <Image source={getImageSource(profile.photos?.[0], DEFAULT_IMAGES.USER_AVATAR)} style={StyleSheet.absoluteFill} />
        )}
        <LinearGradient
          colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.4)', 'rgba(0,0,0,0.88)']}
          locations={[0, 0.32, 1]}
          style={styles.tileShade}
          pointerEvents="none"
        />
        <View style={styles.tileInfo} pointerEvents="none">
          <Text style={styles.tileName} numberOfLines={1}>{name}</Text>
          {!!place && <Text style={styles.tilePlace} numberOfLines={1}>{place}</Text>}
        </View>
        {badges(item)}
      </TouchableOpacity>
    );
  };

  const renderSentItem = ({ item }: { item: SentLikeResponse }) => {
    if (!item || !item.entity) return null;
    const profile = mapEntityToProfile(item.entity);
    return (
      <TouchableOpacity
        style={[styles.sentItemCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
        onPress={() => {
          if (!profile) return;
          setSelectedProfile({ profile, swiperEntityId: item.swiper_entity_id, sent: true });
          setIsDetailMode(true);
        }}
        activeOpacity={0.85}
        accessibilityRole="button"
        accessibilityLabel={`${profile?.name || 'Profile'}. Open profile`}
      >
        {profile?.type === 'group' && profile?.members ? (
          <GroupGridPhoto
            members={profile.members}
            style={[styles.sentPhoto, { backgroundColor: colors.surface2 }]}
          />
        ) : (
          <Image
            source={getImageSource(profile?.photos?.[0], DEFAULT_IMAGES.USER_AVATAR)}
            style={[styles.sentPhoto, { backgroundColor: colors.surface2 }]}
          />
        )}
        <View style={styles.sentInfo}>
          <View style={styles.sentNameRow}>
            <Text style={[styles.sentName, { color: colors.text }]} numberOfLines={1}>
              {profile?.name}, {profile?.age || ''}
            </Text>
            {!!(profile?.verified) && (
              <CheckCircle2 size={16} color={colors.white} fill={colors.crush} />
            )}
            {item.is_crush && (
              <View style={[styles.crushChipSmall, { backgroundColor: colors.crush }]}>
                <Star size={10} color="#FFFFFF" fill="#FFFFFF" />
                <Text style={styles.crushChipSmallText}>Crush</Text>
              </View>
            )}
          </View>
          <CountdownTimer expiresAt={item.expires_at} colors={colors} />
        </View>
        <TouchableOpacity
          style={[styles.unlikeButton, { backgroundColor: colors.primarySoft }]}
          onPress={() => profile && unlikeMutation.mutate({ targetEntityId: profile.id, swiperEntityId: item.swiper_entity_id })}
          disabled={unlikeMutation.isPending}
          accessibilityRole="button"
          accessibilityLabel={`Take back your like for ${profile?.name || 'this person'}`}
        >
          <X size={20} color={colors.primaryText} />
        </TouchableOpacity>
      </TouchableOpacity>
    );
  };

  const isLoading = activeTab === 'incoming' ? isLoadingIncoming : isLoadingSent;

  const tabs: { id: TabType; label: string }[] = [
    { id: 'incoming', label: likesCount > 0 ? `Likes you · ${likesCount}` : 'Likes you' },
    { id: 'sent', label: 'Likes sent' },
  ];

  const premiumCard = (
    <TouchableOpacity
      activeOpacity={0.9}
      onPress={() => setShowSubscription(true)}
      style={[styles.premiumCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
      accessibilityRole="button"
      accessibilityLabel="See who likes you. Upgrade to Premium"
    >
      {isDark && (
        <LinearGradient
          colors={['#2A1416', colors.surface]}
          locations={[0, 0.7]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        />
      )}
      <View style={[styles.crownTile, { backgroundColor: colors.amberSoft }]}>
        <Crown size={22} color={colors.amber} fill={colors.amber} />
      </View>
      <View style={styles.premiumText}>
        <Text style={[styles.premiumTitle, { color: colors.text }]}>See who likes you</Text>
        <Text style={[styles.premiumSubtitle, { color: colors.textSecondary }]}>
          Match with them in one tap, with Premium.
        </Text>
      </View>
      <View style={[styles.upgradePill, { backgroundColor: colors.primary }]}>
        <Text style={styles.upgradeText}>Upgrade</Text>
      </View>
    </TouchableOpacity>
  );

  const listFooter = (fetching: boolean) => (
    <View style={{ height: tabBarSpace }}>
      {fetching && <ActivityIndicator size="small" color={colors.primary} style={styles.footerSpinner} />}
    </View>
  );

  return (
    <SafeAreaView edges={['top']} style={[styles.screen, { backgroundColor: colors.background }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={colors.background} />
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]} accessibilityRole="header">Likes</Text>
        <View
          accessibilityRole="tablist"
          style={[
            styles.segment,
            // A white pill on a white track would vanish in light mode.
            { backgroundColor: isDark ? colors.surface : colors.surface2, borderColor: colors.border },
          ]}
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <TouchableOpacity
                key={tab.id}
                style={[styles.segmentTab, active && styles.segmentTabActive]}
                onPress={() => setActiveTab(tab.id)}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                accessibilityLabel={tab.label}
              >
                <Text
                  style={active ? styles.segmentTextActive : [styles.segmentText, { color: colors.textSecondary }]}
                  numberOfLines={1}
                >
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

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
        onSendMessage={async () => {
          const mData = matchData;
          setMatchData(null);
          if (!mData?.matchId) return;
          try {
            const res = await chatApi.getConversationByMatch(mData.matchId);
            const conv = res.data;
            useChatStore.getState().mergePresence([conv]);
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
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  header: {
    paddingTop: 20,
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 14,
  },
  title: {
    ...font('extrabold', 28, 34),
    letterSpacing: -0.5,
  },
  segment: {
    flexDirection: 'row',
    padding: 4,
    borderWidth: 1,
    borderRadius: radius.pill,
  },
  segmentTab: {
    flex: 1,
    minHeight: 36,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  segmentTabActive: {
    backgroundColor: '#FFFFFF',
  },
  segmentText: {
    ...font('semibold', 14),
  },
  segmentTextActive: {
    ...font('extrabold', 14),
    color: '#17181C',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    paddingHorizontal: GUTTER,
    gap: GUTTER,
  },
  gridRow: {
    gap: GUTTER,
  },
  footerSpinner: {
    marginVertical: 10,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 100,
  },
  emptyTitle: {
    ...font('extrabold', 20, 26),
    marginBottom: 4,
  },
  emptySubtitle: {
    ...font('regular', 15, 21),
    textAlign: 'center',
    paddingHorizontal: 32,
  },
  premiumCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 14,
    paddingLeft: 16,
    paddingRight: 14,
    borderRadius: radius.section,
    borderWidth: 1,
    overflow: 'hidden',
  },
  crownTile: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  premiumText: {
    flex: 1,
    gap: 2,
  },
  premiumTitle: {
    ...font('extrabold', 15, 20),
  },
  premiumSubtitle: {
    ...font('regular', 13, 18),
  },
  upgradePill: {
    height: 40,
    paddingHorizontal: 16,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  upgradeText: {
    ...font('extrabold', 14),
    color: '#FFFFFF',
  },
  blurredGrid: { flexDirection: 'column' },
  blurredRow: { flex: 1, flexDirection: 'row' },
  blurredCell: { flex: 1 },
  tile: {
    height: TILE_HEIGHT,
    borderRadius: radius.section,
    overflow: 'hidden',
  },
  tileShade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '50%',
  },
  tileInfo: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 12,
  },
  tileName: {
    ...font('extrabold', 17, 22),
    color: glass.content,
  },
  tilePlace: {
    ...font('medium', 12, 16),
    color: glass.contentSecondary,
  },
  lockOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15, 16, 19, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  lockText: {
    ...font('bold', 13),
    color: glass.content,
  },
  crushChip: {
    position: 'absolute',
    top: 10,
    left: 10,
    height: 26,
    paddingHorizontal: 11,
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  crushChipText: {
    ...font('bold', 12),
    color: '#FFFFFF',
  },
  boostBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 30,
    height: 30,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: glass.background,
    borderWidth: 1,
    borderColor: glass.border,
  },
  sentItemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.section,
    padding: 12,
    borderWidth: 1,
  },
  sentPhoto: {
    width: 60,
    height: 60,
    borderRadius: 30,
  },
  sentInfo: {
    flex: 1,
    marginLeft: 14,
  },
  sentNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sentName: {
    ...font('extrabold', 17, 22),
    flexShrink: 1,
  },
  crushChipSmall: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 7,
    height: 20,
    borderRadius: radius.pill,
    gap: 3,
  },
  crushChipSmallText: {
    ...font('bold', 10),
    color: '#FFFFFF',
  },
  sentTime: {
    ...font('medium', 13),
  },
  countdownContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  unlikeButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
