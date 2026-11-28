import React, { useCallback, useRef } from 'react';
import { useUserStore } from '../../../store/useUserStore';
import { swipeService } from '../../../services/api/swipe';
import { toSwipeFilter } from '../filters';
import { mapEntityToProfile } from '../../../utils/userMapper';
import { Profile } from '../../../shared/types/profile';
import SharedSwipeDeck from './SharedSwipeDeck';
import ProfileCard from './ProfileCard';

interface UserSwipeDeckProps {
  filters?: any;
  isDetailMode: boolean;
  setIsDetailMode: (mode: boolean) => void;
  onOpenSubscription?: () => void;
  /** The screen's controls, drawn over the top of the card. */
  header?: (onPhoto: boolean) => React.ReactNode;
}

export default function UserSwipeDeck({
  filters,
  isDetailMode,
  setIsDetailMode,
  onOpenSubscription,
  header,
}: UserSwipeDeckProps) {
  const { userData } = useUserStore();
  const swiperEntityId = userData.entityId;


  // Read at fetch time, so fetchBatch keeps its identity (resetKey restarts the deck).
  const latest = useRef({ filters });
  latest.current = { filters };

  const fetchBatch = useCallback(async (): Promise<Profile[]> => {
    const { filters: f } = latest.current;
    if (!swiperEntityId) return [];
    const candidates = await swipeService.getCandidates(toSwipeFilter(f, swiperEntityId, 'user'));
    return candidates
      .map((e: any) => mapEntityToProfile(e))
      .filter((p): p is Profile => p !== null);
  }, [swiperEntityId]);

  return (
    <SharedSwipeDeck
      swiperEntityId={swiperEntityId}
      fetchBatch={fetchBatch}
      resetKey={JSON.stringify(filters ?? {})}
      emptyMessage="No more profiles"
      emptySubtitle="Check back later for new people!"
      isDetailMode={isDetailMode}
      setIsDetailMode={setIsDetailMode}
      onOpenSubscription={onOpenSubscription}
      header={header}
      renderCard={(card, onToggleDetail, height) => (
        <ProfileCard profile={card} height={height} onToggleDetail={onToggleDetail} />
      )}
    />
  );
}
