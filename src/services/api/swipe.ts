import apiClient from '../../lib/api';
import { EntityResponse } from '../../shared/types/entity';

export interface MatchResponse {
  is_match: boolean;
  match_id?: string;
  matched_entity?: EntityResponse;
}

export interface SwipeFilter {
  distance?: number;
  // true: only candidates within distance; false: those first, then the nearest beyond it.
  strict_distance?: boolean;
  min_age?: number;
  max_age?: number;
  genders?: string[];
  interests?: string[];
  relationship_types?: string[];
  // Search center; used by the server only when the plan has passport_mode.
  latitude?: number;
  longitude?: number;
  min_height?: number;
  max_height?: number;
  entity_type?: 'user' | 'group'; // "user" = Yourself deck, "group" = Double Date deck
  swiper_entity_id: string; // REQUIRED: The entity (user or group) that is swiping
}

interface IncomingLikeBase {
  /** The like's own ID (not who sent it): a stable key across pages. */
  id: string;
  is_crush: boolean;
  is_boosted: boolean;
  swipe_time: string;
  target_entity_id: string; // the entity (user or group) this like was sent to
}

/**
 * A like you received. Without the see_likes plan feature it is locked: the
 * server leaves out who sent it, and blurred_photos (tiny JPEG data URLs, one
 * per person) stand in.
 */
export type IncomingLikeResponse =
  | (IncomingLikeBase & { locked: false; entity: EntityResponse })
  | (IncomingLikeBase & { locked: true; blurred_photos: string[] });

export interface SentLikeResponse {
  /** The like's own ID: a stable key across pages. */
  id: string;
  entity: EntityResponse;
  is_crush: boolean;
  is_boosted: boolean;
  created_at: string;
  expires_at: string;
  swiper_entity_id: string; // the entity (user or group) that sent this like
}

export interface LikesSummaryResponse {
  count: number;
  /** The latest liker's photo, blurred by the server (a tiny JPEG data URL), or "". */
  last_photo: string;
}

export const swipeService = {
  /**
   * Get likes summary (count and last photo)
   */
  getLikesSummary: async () => {
    const response = await apiClient.get<LikesSummaryResponse>('/swipe/likes/count');
    return response.data;
  },
  /**
   * Get swipe candidates list, filtered by entity_type if provided.
   */
  getCandidates: async (filter: SwipeFilter) => {
    const response = await apiClient.get('/swipe/candidates', { params: filter });
    return response.data as EntityResponse[];
  },

  /**
   * Rewind: take back the last swipe when it was a pass, so the card can be
   * seen again (plans with the rewind feature). The server refuses a like or
   * crush, or a swipe that is no longer the last (409), and other plans (402).
   */
  rewind: async (swiperEntityId: string, swipedEntityId: string) => {
    const response = await apiClient.post('/swipe/rewind', {
      swiper_entity_id: swiperEntityId,
      swiped_entity_id: swipedEntityId,
    });
    return response.data;
  },

  /**
   * Record a swipe action (LIKE, PASS, or CRUSH)
   */
  swipe: async (swiperEntityId: string, swipedEntityId: string, direction: 'LIKE' | 'PASS' | 'CRUSH') => {
    const response = await apiClient.post('/swipe/', {
      swiper_entity_id: swiperEntityId,
      swiped_entity_id: swipedEntityId,
      direction: direction,
    });
    return response.data as MatchResponse;
  },

  /**
   * Get list of entities who have liked or crushed on the current active entity
   */
  getIncomingLikes: async (limit?: number, offset?: number) => {
    const response = await apiClient.get('/swipe/likes', { params: { limit, offset } });
    return response.data as IncomingLikeResponse[];
  },

  /**
   * Get list of entities the current active entity has liked
   */
  getSentLikes: async (limit?: number, offset?: number) => {
    const response = await apiClient.get('/swipe/likes/sent', { params: { limit, offset } });
    return response.data as SentLikeResponse[];
  },

  /**
   * Unmatch an entity
   */
  unmatch: async ({ swiperEntityId, targetEntityId }: { swiperEntityId: string, targetEntityId: string }) => {
    const response = await apiClient.post(`/swipe/unmatch/${targetEntityId}`, null, {
      params: { swiper_entity_id: swiperEntityId }
    });
    return response.data;
  },
 
  /**
   * Unlike an entity (remove a sent like)
   */
  unlike: async ({ swiperEntityId, targetEntityId }: { swiperEntityId: string, targetEntityId: string }) => {
    const response = await apiClient.delete(`/swipe/unlike/${targetEntityId}`, {
      params: { swiper_entity_id: swiperEntityId }
    });
    return response.data;
  },
};
