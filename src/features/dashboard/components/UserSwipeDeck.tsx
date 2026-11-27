import React, { useCallback, useMemo, useRef } from 'react';
import { useUserStore } from '../../../store/useUserStore';
import { swipeService, SwipeFilter } from '../../../services/api/swipe';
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

  const userCoords = useMemo(() => ({
    latitude: userData.latitude ?? 0,
    longitude: userData.longitude ?? 0,
  }), [userData.latitude, userData.longitude]);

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
      entity_type: 'user',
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
