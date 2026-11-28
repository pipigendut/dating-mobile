import React, { useCallback, useMemo, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useUserStore } from '../../../store/useUserStore';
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
  const { userData } = useUserStore();
  const { group, setGroup } = useGroupStore();

  const userCoords = useMemo(() => ({
    latitude: userData.latitude ?? 0,
    longitude: userData.longitude ?? 0,
  }), [userData.latitude, userData.longitude]);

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

  // Read at fetch time, so a location update does not restart the deck.
  const latest = useRef({ filters, userCoords });
  latest.current = { filters, userCoords };

  const fetchBatch = useCallback(async (): Promise<Profile[]> => {
    const { filters: f, userCoords: coords } = latest.current;
    if (!swiperEntityId) return [];
    const candidates = await swipeService.getCandidates(toSwipeFilter(f, swiperEntityId, 'group'));
    return candidates
      .map((e: any) => mapEntityToProfile(e, coords))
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
