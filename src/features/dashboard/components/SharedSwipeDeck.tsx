import React, { useCallback, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Heart, X, Star, RotateCcw, Lock } from 'lucide-react-native';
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
import { useSubscriptionStatus } from '../../../services/api/monetization';
import { SwipeDeck, SwipeDeckHandle, SwipeDirection } from '../deck/SwipeDeck';
import { useCandidateQueue } from '../deck/useCandidateQueue';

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
  renderCard: (
    card: Profile,
    onToggleDetail: (mode: boolean, config?: { hideActions?: boolean }) => void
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
  const [hideActionsInDetail, setHideActionsInDetail] = React.useState(false);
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
          matchedUser: mapEntityToProfile(matchedEntity, {
            latitude: userData.latitude ?? 0,
            longitude: userData.longitude ?? 0,
          }),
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
      // Out of today's likes or swipes: a plan lifts the limit.
      if (err?.response?.status === 429 && /limit reached/i.test(msg)) {
        useToastStore
          .getState()
          .showToast(
            /like/i.test(msg)
              ? "You've used today's likes. Get a plan for unlimited likes."
              : "You've used today's swipes. Come back tomorrow, or get a plan.",
            'info'
          );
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

  const toggleDetail = (card: Profile, mode: boolean, config?: { hideActions?: boolean }) => {
    setSelectedProfile(card);
    setHideActionsInDetail(!!config?.hideActions);
    setIsDetailMode(mode);
  };

  return (
    <View style={styles.container}>
      <View style={styles.swiperContainer}>
        {profiles.length === 0 && (isPreparing || deck.loading || (!deck.exhausted && !deck.error && !!swiperEntityId)) ? (
          <View style={styles.emptyContainer}>
            <ActivityIndicator size="large" color="#ef4444" />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>Finding perfect matches...</Text>
          </View>
        ) : profiles.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={[styles.emptyTitle, { color: colors.text }]}>
              {deck.error ? 'Could not load profiles' : emptyMessage}
            </Text>
            <Text style={styles.emptySubtitle}>{deck.error ? 'Check your connection and try again.' : emptySubtitle}</Text>
            <TouchableOpacity style={styles.refreshButton} onPress={handleRefresh}>
              <Text style={styles.refreshButtonText}>Refresh</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <SwipeDeck
            ref={deckRef}
            cards={profiles}
            disabled={isDetailMode}
            onSwiped={handleSwiped}
            renderCard={(card) => renderCard(card, (mode, config) => toggleDetail(card, mode, config))}
          />
        )}
      </View>

      {isDetailMode && selectedProfile && (
        <ExpandedProfileModal
          profile={selectedProfile}
          onClose={() => setIsDetailMode(false)}
          onLike={() => deckRef.current?.swipe('right')}
          onPass={() => deckRef.current?.swipe('left')}
          onCrush={() => deckRef.current?.swipe('top')}
          showActions={!hideActionsInDetail}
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
              const conv = (res as any).data || res;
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

      {/* Action Buttons */}
      {profiles.length > 0 && (
        <View style={styles.buttonsContainer}>
          <TouchableOpacity
            style={[styles.button, styles.passButton, { backgroundColor: colors.surface, borderColor: colors.border }]}
            accessibilityRole="button"
            accessibilityLabel="Pass"
            onPress={() => {
              deckRef.current?.swipe('left');
              setIsDetailMode(false);
            }}
          >
            <X size={32} color="#ef4444" strokeWidth={3} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.button,
              styles.rewindButton,
              { backgroundColor: colors.surface, borderColor: colors.border },
              canRewind && !lastWasPass && styles.buttonDisabled,
            ]}
            onPress={handleRewind}
            // Only the last swipe, and only a pass: a like has been sent.
            disabled={rewinding || (canRewind && !lastWasPass)}
            accessibilityRole="button"
            accessibilityLabel={canRewind ? 'Rewind last pass' : 'Rewind last pass (Premium)'}
          >
            {rewinding ? (
              <ActivityIndicator size="small" color={colors.textSecondary} />
            ) : (
              <RotateCcw size={20} color={canRewind ? '#f59e0b' : colors.textSecondary} strokeWidth={2.5} />
            )}
            {!canRewind && (
              <View style={styles.lockBadge}>
                <Lock size={10} color="#fff" strokeWidth={3} />
              </View>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.button, styles.crushButton]}
            accessibilityRole="button"
            accessibilityLabel="Crush"
            onPress={() => {
              deckRef.current?.swipe('top');
              setIsDetailMode(false);
            }}
          >
            <Star size={24} color="white" fill="white" />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.button, styles.likeButton]}
            accessibilityRole="button"
            accessibilityLabel="Like"
            onPress={() => {
              deckRef.current?.swipe('right');
              setIsDetailMode(false);
            }}
          >
            <Heart size={32} color="white" fill="white" />
          </TouchableOpacity>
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
  },
  buttonsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingBottom: 2,
    gap: 15,
    zIndex: 100,
  },
  button: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
  },
  passButton: {
    width: 65,
    height: 65,
    borderWidth: 1,
  },
  rewindButton: {
    width: 46,
    height: 46,
    borderWidth: 1,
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
    backgroundColor: '#f59e0b',
    alignItems: 'center',
    justifyContent: 'center',
  },
  crushButton: {
    width: 50,
    height: 50,
    backgroundColor: '#3b82f6',
  },
  likeButton: {
    width: 65,
    height: 65,
    backgroundColor: '#ef4444',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 10,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 16,
    color: '#6b7280',
    textAlign: 'center',
  },
  refreshButton: {
    marginTop: 20,
    backgroundColor: '#ef4444',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
  refreshButtonText: {
    color: 'white',
    fontWeight: 'bold',
  },
});
