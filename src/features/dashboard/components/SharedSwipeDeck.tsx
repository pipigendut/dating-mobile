import React, { useCallback, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, useWindowDimensions } from 'react-native';
import { Heart, X, Star, RotateCcw, Lock, ChevronUp } from 'lucide-react-native';
import { useMutation } from '@tanstack/react-query';
import { Profile } from '../../../shared/types/profile';
import { swipeService, MatchResponse } from '../../../services/api/swipe';
import ExpandedProfileModal from './ExpandedProfileModal';
import { useConfirmBlock } from '../../../shared/hooks/useConfirmBlock';
import { useReportStore } from '../../../store/useReportStore';
import MatchModal from './MatchModal';
import { useUserStore } from '../../../store/useUserStore';
import { useToastStore } from '../../../store/useToastStore';
import { useTheme } from '../../../shared/hooks/useTheme';
import { mapEntityToProfile } from '../../../utils/userMapper';
import { useNavigation } from '@react-navigation/native';
import { chatApi } from '../../../services/api/chat';
import { useChatStore } from '../../../store/useChatStore';
import { useSubscriptionStatus } from '../../../services/api/monetization';
import { CARD_HEADER_SPACE, CARD_MARGIN, CARD_TOP, SwipeDeck, SwipeDeckHandle, SwipeDirection } from '../deck/SwipeDeck';
import { useCandidateQueue } from '../deck/useCandidateQueue';
import { useTabBarSpace } from '../../../app/navigation/FloatingTabBar';
import { GlassButton } from '../../../shared/components/ui/Glass';
import { darkColors, font, glass } from '../../../shared/theme/theme';

const DECK_TOP = 4;
const ACTIONS_BOTTOM = 18;
const ACTIONS_INSET = CARD_MARGIN + 14;
const SMALL_BUTTON = 46;
const CRUSH_BUTTON = 50;
const PILL_HEIGHT = 58;
const PILL_MAX_WIDTH = 88;

type SwipeKind = 'LIKE' | 'PASS' | 'CRUSH';
/** A card swiped this session and how. */
interface Swiped {
  profile: Profile;
  direction: SwipeKind;
}

export interface SharedSwipeDeckProps {
  swiperEntityId?: string;
  /** Fetches one batch of candidates; the deck asks again before it runs low. */
  fetchBatch: () => Promise<Profile[]>;
  /** Changing it starts a new deck (other filters). Location updates do not. */
  resetKey: string;
  /** Something else is still loading (e.g. the user's group). */
  isPreparing?: boolean;
  /** Also run on Refresh (e.g. reload the group). */
  onRefresh?: () => void;
  emptyMessage: string;
  emptySubtitle: string;
  isDetailMode: boolean;
  setIsDetailMode: (mode: boolean) => void;
  /** Opens the plans (rewind is part of a subscription). */
  onOpenSubscription?: () => void;
  /** The screen's controls, drawn over the top of the card (or of the empty deck). */
  header?: (onPhoto: boolean) => React.ReactNode;
  renderCard: (
    card: Profile,
    onToggleDetail: (mode: boolean) => void,
    height: number
  ) => React.ReactNode | null;
}

export default function SharedSwipeDeck({
  swiperEntityId,
  fetchBatch,
  resetKey,
  isPreparing,
  onRefresh,
  emptyMessage,
  emptySubtitle,
  isDetailMode,
  setIsDetailMode,
  onOpenSubscription,
  header,
  renderCard,
}: SharedSwipeDeckProps) {
  const navigation = useNavigation<any>();
  const deckRef = useRef<SwipeDeckHandle>(null);
  
  const [selectedProfile, setSelectedProfile] = React.useState<Profile | null>(null);
  const [matchData, setMatchData] = React.useState<{ 
    isVisible: boolean, 
    matchedUser: Profile | null, 
    matchedUserId?: string, 
    matchId?: string,
    isGroup?: boolean,
    matchedEntityPhotos?: string[] 
  }>({
    isVisible: false,
    matchedUser: null,
    matchedUserId: undefined,
  });
  // Swiped this session, most recent last, for the rewind button.
  const history = useRef<Swiped[]>([]);
  // Only a pass can be rewound, and only the last swipe.
  const [lastWasPass, setLastWasPass] = React.useState(false);
  // Swipes still being sent, by card: a rewind waits for its swipe to land.
  const pending = useRef(new Map<string, Promise<unknown>>());
  const [rewinding, setRewinding] = React.useState(false);
  const { data: subscription } = useSubscriptionStatus();
  const canRewind = !!subscription?.features?.rewind;
  const remember = (next: Swiped[]) => {
    history.current = next;
    setLastWasPass(next[next.length - 1]?.direction === 'PASS');
  };

  const { userData } = useUserStore();
  const { colors } = useTheme();
  const tabBarSpace = useTabBarSpace();
  const { width } = useWindowDimensions();
  const [deckHeight, setDeckHeight] = React.useState(0);
  const userPhoto = (userData.photos?.find(p => p.isMain) || userData.photos?.[0])?.url;

  const photoOf = useCallback((p: Profile) => p.mainPhoto || p.photos?.[0], []);
  const deck = useCandidateQueue<Profile>({
    fetchBatch,
    resetKey: `${swiperEntityId ?? ''}|${resetKey}`,
    enabled: !!swiperEntityId && !isPreparing,
    photoOf,
  });
  const profiles = deck.queue;

  const swipeMutation = useMutation({
    mutationFn: ({ profile, direction }: { profile: Profile, direction: 'LIKE' | 'PASS' | 'CRUSH' }) => {
      if (!swiperEntityId) throw new Error('No swiper entity ID');
      return swipeService.swipe(swiperEntityId, profile.id, direction);
    },
    onSuccess: (data: MatchResponse, variables) => {
      if (variables.direction === 'CRUSH') {
        useUserStore.getState().decrementConsumable('crush', 1);
      }

      if (data.is_match && data.matched_entity) {
        const matchedEntity = data.matched_entity;
        const isGroup = matchedEntity.type === 'group';
        
        setMatchData({
          isVisible: true,
          matchedUser: mapEntityToProfile(matchedEntity),
          matchedUserId: matchedEntity.id,
          matchId: data.match_id,
          isGroup,
          matchedEntityPhotos: matchedEntity.group?.main_photos,
        });
      }

    },
    onError: (err: any, variables: { profile: Profile; direction: 'LIKE' | 'PASS' | 'CRUSH' }) => {
      console.error('Swipe error:', err);
      // The swipe was not recorded: the card comes back on top.
      remember(history.current.filter(h => h.profile.id !== variables.profile.id));
      deck.putBack(variables.profile);

      const msg = err?.response?.data?.message || err?.response?.data?.error || 'Failed to record swipe';
      // Out of likes for now (passes are never limited): a plan lifts it.
      if (err?.response?.status === 429 && /like limit reached/i.test(msg)) {
        useToastStore
          .getState()
          .showToast("You're out of likes for now. Get a plan for unlimited likes.", 'info');
        onOpenSubscription?.();
        return;
      }
      useToastStore.getState().showToast(msg, 'error');
    }
  });

  const handleRefresh = () => {
    remember([]);
    onRefresh?.();
    deck.refresh();
  };

  const DIRECTION: Record<SwipeDirection, SwipeKind> = { left: 'PASS', right: 'LIKE', top: 'CRUSH' };
  const handleSwiped = (profile: Profile, direction: SwipeDirection) => {
    deck.take(profile.id);
    remember([...history.current, { profile, direction: DIRECTION[direction] }]);
    const sent = swipeMutation
      .mutateAsync({ profile, direction: DIRECTION[direction] })
      .catch(() => undefined) // reported in onError
      .finally(() => pending.current.delete(profile.id));
    pending.current.set(profile.id, sent);
    setIsDetailMode(false);
  };

  // Takes back the last pass on the server, then shows the card again.
  // Subscribers with rewind only; others see the plans.
  const handleRewind = async () => {
    if (!canRewind) {
      if (onOpenSubscription) onOpenSubscription();
      else useToastStore.getState().showToast('Rewind is part of Premium.', 'info');
      return;
    }
    const last = history.current[history.current.length - 1];
    if (!last || last.direction !== 'PASS' || rewinding || !swiperEntityId) return;
    setRewinding(true);
    try {
      await pending.current.get(last.profile.id);
      // The swipe failed and the card is already back.
      if (!history.current.includes(last)) return;
      await swipeService.rewind(swiperEntityId, last.profile.id);
      remember(history.current.filter(h => h !== last));
      deck.putBack(last.profile);
    } catch (err: any) {
      const status = err?.response?.status;
      if (status === 402) {
        onOpenSubscription?.();
        return;
      }
      if (status === 409) {
        // No longer the last swipe: it cannot come back.
        remember(history.current.filter(h => h !== last));
      }
      useToastStore.getState().showToast(err?.response?.data?.message || 'Could not rewind', 'error');
    } finally {
      setRewinding(false);
    }
  };

  const confirmBlock = useConfirmBlock();
  const openReport = useReportStore(state => state.open);

  // A blocked profile leaves the deck without recording a swipe (which the
  // server would refuse after the block anyway).
  const dropBlocked = (profile: Profile) => {
    setIsDetailMode(false);
    deck.take(profile.id);
  };
  const handleBlock = (profile: Profile) => confirmBlock(profile, () => dropBlocked(profile));
  const handleReport = (profile: Profile) =>
    openReport({
      entityId: profile.id,
      name: profile.name,
      isGroup: profile.type === 'group',
      onBlocked: () => dropBlocked(profile),
    });

  const toggleDetail = (card: Profile, mode: boolean) => {
    setSelectedProfile(card);
    setIsDetailMode(mode);
  };

  // Choosing from the open profile swipes the card and goes back to the deck.
  const chooseInDetail = (direction: 'left' | 'right' | 'top') => {
    deckRef.current?.swipe(direction);
    setIsDetailMode(false);
  };

  const top = profiles[0];
  // The pills give way on narrow screens so the row always fits.
  const fixed = SMALL_BUTTON * 2 + CRUSH_BUTTON + 6 * 4;
  const pillWidth = Math.min(PILL_MAX_WIDTH, Math.floor((width - ACTIONS_INSET * 2 - fixed) / 2));

  return (
    <View style={styles.container}>
      <View
        style={[styles.swiperContainer, { marginBottom: tabBarSpace }]}
        onLayout={(e) => setDeckHeight(e.nativeEvent.layout.height)}
      >
        {profiles.length === 0 && (isPreparing || deck.loading || (!deck.exhausted && !deck.error && !!swiperEntityId)) ? (
          <View style={styles.emptyContainer}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>Finding perfect matches...</Text>
          </View>
        ) : profiles.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={[styles.emptyTitle, { color: colors.text }]}>
              {deck.error ? 'Could not load profiles' : emptyMessage}
            </Text>
            <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
              {deck.error ? 'Check your connection and try again.' : emptySubtitle}
            </Text>
            {/* The last card was passed: the buttons under the cards are gone
                with it, so its rewind is offered here. */}
            {lastWasPass && (
              <TouchableOpacity
                style={[styles.emptyRewind, { backgroundColor: colors.surface, borderColor: colors.border }]}
                onPress={handleRewind}
                disabled={rewinding}
                accessibilityRole="button"
                accessibilityLabel={canRewind ? 'Rewind last pass' : 'Rewind last pass (Premium)'}
                accessibilityState={{ busy: rewinding }}
              >
                {rewinding ? (
                  <ActivityIndicator size="small" color={colors.text} />
                ) : (
                  <>
                    {canRewind ? (
                      <RotateCcw size={18} color={darkColors.amber} strokeWidth={2.6} />
                    ) : (
                      <Lock size={16} color={colors.textSecondary} strokeWidth={2.6} />
                    )}
                    <Text style={[styles.emptyRewindText, { color: colors.text }]}>Rewind last pass</Text>
                  </>
                )}
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={[styles.refreshButton, { backgroundColor: colors.primary }, lastWasPass && styles.refreshAfterRewind]}
              onPress={handleRefresh}
              accessibilityRole="button"
            >
              <Text style={styles.refreshButtonText}>Refresh</Text>
            </TouchableOpacity>
          </View>
        ) : deckHeight > 0 ? (
          <SwipeDeck
            ref={deckRef}
            cards={profiles}
            disabled={isDetailMode}
            onSwiped={handleSwiped}
            renderCard={(card) =>
              renderCard(card, (mode) => toggleDetail(card, mode), deckHeight - CARD_TOP)
            }
          />
        ) : null}
      </View>

      {header && !isDetailMode && (
        <View style={styles.header} pointerEvents="box-none">
          {header(profiles.length > 0)}
        </View>
      )}
      {isDetailMode && selectedProfile && (
        <ExpandedProfileModal
          profile={selectedProfile}
          onClose={() => setIsDetailMode(false)}
          onLike={() => chooseInDetail('right')}
          onPass={() => chooseInDetail('left')}
          onCrush={() => chooseInDetail('top')}
          onBlock={() => handleBlock(selectedProfile)}
          onReport={() => handleReport(selectedProfile)}
        />
      )}

      {matchData.isVisible && matchData.matchedUser && (
        <MatchModal
          isVisible={matchData.isVisible}
          onClose={() => setMatchData({ ...matchData, isVisible: false })}
          userPhoto={userPhoto}
          matchedUserPhoto={matchData.matchedUser?.mainPhoto || ''}
          matchedUserName={matchData.isGroup ? matchData.matchedUser?.name || 'Group' : matchData.matchedUser?.name || ''}
          isGroup={matchData.isGroup}
          matchedEntityPhotos={matchData.matchedEntityPhotos}
          onSendMessage={async () => {
            const mData = matchData;
            setMatchData({ ...matchData, isVisible: false });
            if (!mData.matchId) return;
            try {
              const res = await chatApi.getConversationByMatch(mData.matchId);
              const conv = res.data;
              useChatStore.getState().mergePresence([conv]);
              navigation.navigate('ChatDetail', {
                conversationId: conv.id,
                participantName: mData.matchedUser?.name || '',
                participantPhoto: mData.matchedUser?.mainPhoto || '',
                participantId: mData.matchedUserId,
                isVerified: false,
                swiperEntityId: conv.swiper_entity_id,
                type: conv.type,
                avatarUrls: conv.avatar_urls
              });
            } catch (e) {
              console.error('Failed to open chat', e);
            }
          }}
        />
      )}

      {/* The choices, over the bottom of the card; they stay while the card is swiped away.
          An open profile has its own. */}
      {top && !isDetailMode && (
        <View style={[styles.actions, { bottom: tabBarSpace + ACTIONS_BOTTOM }]} pointerEvents="box-none">
          <GlassButton
            size={SMALL_BUTTON}
            style={canRewind && !lastWasPass && styles.buttonDisabled}
            onPress={handleRewind}
            // Only the last swipe, and only a pass: a like has been sent.
            disabled={rewinding || (canRewind && !lastWasPass)}
            accessibilityLabel={canRewind ? 'Rewind last pass' : 'Rewind last pass (Premium)'}
            accessibilityState={{ disabled: rewinding || (canRewind && !lastWasPass), busy: rewinding }}
          >
            {rewinding ? (
              <ActivityIndicator size="small" color={glass.content} />
            ) : (
              <RotateCcw size={19} color={canRewind ? darkColors.amber : glass.contentSecondary} strokeWidth={2.6} />
            )}
            {!canRewind && (
              <View style={styles.lockBadge}>
                <Lock size={10} color={darkColors.background} strokeWidth={3} />
              </View>
            )}
          </GlassButton>

          <GlassButton
            size={PILL_HEIGHT}
            width={pillWidth}
            accessibilityLabel="Pass"
            onPress={() => deckRef.current?.swipe('left')}
          >
            <X size={28} color={glass.content} strokeWidth={2.8} />
          </GlassButton>

          <TouchableOpacity
            style={[styles.solid, styles.crushButton, { backgroundColor: colors.crush, shadowColor: colors.crush }]}
            accessibilityRole="button"
            accessibilityLabel="Crush"
            activeOpacity={0.8}
            onPress={() => deckRef.current?.swipe('top')}
          >
            <Star size={21} color={glass.content} fill={glass.content} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.solid, styles.likeButton, { width: pillWidth, backgroundColor: colors.primary, shadowColor: colors.primary }]}
            accessibilityRole="button"
            accessibilityLabel="Like"
            activeOpacity={0.8}
            onPress={() => deckRef.current?.swipe('right')}
          >
            <Heart size={28} color={glass.content} fill={glass.content} />
          </TouchableOpacity>

          <GlassButton
            size={SMALL_BUTTON}
            accessibilityLabel={top.type === 'group' ? `Open the group ${top.name}` : `Open ${top.name}'s profile`}
            onPress={() => toggleDetail(top, true)}
          >
            <ChevronUp size={20} color={glass.content} strokeWidth={2.6} />
          </GlassButton>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  swiperContainer: {
    flex: 1,
    marginTop: DECK_TOP,
  },
  header: {
    position: 'absolute',
    top: DECK_TOP + CARD_TOP + 12,
    left: CARD_MARGIN + 12,
    right: CARD_MARGIN + 12,
  },
  actions: {
    position: 'absolute',
    left: ACTIONS_INSET,
    right: ACTIONS_INSET,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  solid: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
    borderRadius: 999,
    shadowOpacity: 0.45,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  crushButton: {
    width: CRUSH_BUTTON,
    height: CRUSH_BUTTON,
  },
  likeButton: {
    height: PILL_HEIGHT,
  },
  buttonDisabled: {
    opacity: 0.4,
  },
  lockBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: darkColors.amber,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    // Clear of the header drawn over the top.
    paddingTop: CARD_HEADER_SPACE,
  },
  emptyTitle: {
    ...font('extrabold', 24, 30),
    marginBottom: 10,
    textAlign: 'center',
  },
  emptySubtitle: {
    ...font('regular', 16, 22),
    textAlign: 'center',
  },
  emptyRewind: {
    marginTop: 20,
    minHeight: 48,
    paddingHorizontal: 22,
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  emptyRewindText: {
    ...font('extrabold', 15),
  },
  refreshAfterRewind: {
    marginTop: 10,
  },
  refreshButton: {
    marginTop: 20,
    minHeight: 48,
    paddingHorizontal: 24,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  refreshButtonText: {
    ...font('extrabold', 15),
    color: '#FFFFFF',
  },
});
