/** The swipes of a deck: sending them, the rewind of the last pass, and the match they may bring. */
import React, { useRef } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Profile } from '../../../shared/types/profile';
import { swipeService, MatchResponse } from '../../../services/api/swipe';
import { useUserStore } from '../../../store/useUserStore';
import { useToastStore } from '../../../store/useToastStore';
import { mapEntityToProfile } from '../../../utils/userMapper';
import { useSubscriptionStatus } from '../../../services/api/monetization';
import { SwipeDirection } from '../deck/SwipeDeck';
import { useCandidateQueue } from '../deck/useCandidateQueue';
import { apiMessage } from '../../../lib/apiError';

type SwipeKind = 'LIKE' | 'PASS' | 'CRUSH';
/** A card swiped this session and how. */
interface Swiped {
  profile: Profile;
  direction: SwipeKind;
}

/** The match shown after a swipe. */
export interface DeckMatch {
  isVisible: boolean,
  matchedUser: Profile | null,
  matchedUserId?: string,
  matchId?: string,
  isGroup?: boolean,
  matchedEntityPhotos?: string[]
}

interface Options {
  swiperEntityId?: string;
  deck: Pick<ReturnType<typeof useCandidateQueue<Profile>>, 'take' | 'putBack' | 'refresh'>;
  onRefresh?: () => void;
  onOpenSubscription?: () => void;
  setIsDetailMode: (mode: boolean) => void;
}

export function useDeckSwipes({ swiperEntityId, deck, onRefresh, onOpenSubscription, setIsDetailMode }: Options) {
  const [matchData, setMatchData] = React.useState<DeckMatch>({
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

      const msg = apiMessage(err, err?.response?.data?.error || 'Failed to record swipe');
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
      useToastStore.getState().showToast(apiMessage(err, 'Could not rewind'), 'error');
    } finally {
      setRewinding(false);
    }
  };

  return { matchData, setMatchData, lastWasPass, rewinding, canRewind, handleRefresh, handleSwiped, handleRewind };
}
