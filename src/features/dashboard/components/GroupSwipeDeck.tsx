import React, { useCallback, useMemo, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useUserStore } from '../../../store/useUserStore';
import { useGroupStore } from '../../../store/useGroupStore';
import { swipeService, SwipeFilter } from '../../../services/api/swipe';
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
  const latest = useRef({ filters, userData, userCoords });
  latest.current = { filters, userData, userCoords };

  const fetchBatch = useCallback(async (): Promise<Profile[]> => {
    const { filters: f, userData: u, userCoords: coords } = latest.current;
    if (!swiperEntityId) return [];
    const apiFilter: SwipeFilter = {
      swiper_entity_id: swiperEntityId,
      distance: f?.distance,
      min_age: f?.ageRange?.[0],
      max_age: f?.ageRange?.[1],
      genders: f?.gender,
      interests: f?.interests,
      relationship_types: f?.lookingFor,
      latitude: f?.explorerMode && f?.latitude ? f.latitude : u.latitude,
      longitude: f?.explorerMode && f?.longitude ? f.longitude : u.longitude,
      min_height: f?.heightRange?.[0],
      max_height: f?.heightRange?.[1],
      entity_type: 'group',
    };
    const candidates = await swipeService.getCandidates(apiFilter);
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
