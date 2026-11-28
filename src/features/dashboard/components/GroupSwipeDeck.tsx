import React, { useCallback, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useGroupStore } from '../../../store/useGroupStore';
import { swipeService } from '../../../services/api/swipe';
import { toSwipeFilter } from '../filters';
import { userService } from '../../../services/api/user';
import { mapEntityToProfile } from '../../../utils/userMapper';
import { Profile } from '../../../shared/types/profile';
import SharedSwipeDeck from './SharedSwipeDeck';
import GroupCard from './GroupCard';

interface GroupSwipeDeckProps {
  filters?: any;
  isDetailMode: boolean;
  setIsDetailMode: (mode: boolean) => void;
  onOpenSubscription?: () => void;
  /** The screen's controls, drawn over the top of the card. */
  header?: (onPhoto: boolean) => React.ReactNode;
}

export default function GroupSwipeDeck({
  filters,
  isDetailMode,
  setIsDetailMode,
  onOpenSubscription,
  header,
}: GroupSwipeDeckProps) {
  const { group, setGroup } = useGroupStore();


  const { refetch: refetchGroup, isLoading: isLoadingGroup } = useQuery({
    queryKey: ['user-group'],
    queryFn: async () => {
      try {
        const data = await userService.getMyGroup();
        setGroup(data);
        return data;
      } catch {
        setGroup(null);
        return null;
      }
    },
  });

  const swiperEntityId = group?.entity_id ?? group?.id;

  // Read at fetch time, so fetchBatch keeps its identity (resetKey restarts the deck).
  const latest = useRef({ filters });
  latest.current = { filters };

  const fetchBatch = useCallback(async (): Promise<Profile[]> => {
    const { filters: f } = latest.current;
    if (!swiperEntityId) return [];
    const candidates = await swipeService.getCandidates(toSwipeFilter(f, swiperEntityId, 'group'));
    return candidates
      .map((e: any) => mapEntityToProfile(e))
      .filter((p): p is Profile => p !== null);
  }, [swiperEntityId]);

  return (
    <SharedSwipeDeck
      swiperEntityId={swiperEntityId}
      fetchBatch={fetchBatch}
      resetKey={JSON.stringify(filters ?? {})}
      isPreparing={isLoadingGroup}
      onRefresh={() => refetchGroup()}
      emptyMessage={group ? 'No double date groups nearby' : 'Create a group first!'}
      emptySubtitle={group ? 'Check back later!' : 'Go to your profile to start a group!'}
      isDetailMode={isDetailMode}
      setIsDetailMode={setIsDetailMode}
      onOpenSubscription={onOpenSubscription}
      header={header}
      renderCard={(card, onToggleDetail, height) => (
        <GroupCard profile={card} height={height} onToggleDetail={onToggleDetail} />
      )}
    />
  );
}
