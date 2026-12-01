import apiClient from '../../lib/api';
import { EntityResponse } from '../../shared/types/entity';
import { MediaResponse } from './media';

export interface ChatMetadata {
  gif_provider?: string;
  image_width?: number;
  image_height?: number;
}

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  type: 'text' | 'image' | 'gif';
  content: string;
  metadata: ChatMetadata;
  /** Uploaded attachment of an image message. Its url may expire. */
  media?: MediaResponse;
  created_at: string;
  is_read: boolean;
  sender_name?: string;
  sender_photo_url?: string;
}

/** The other person's activity, in direct chats where both show theirs. */
export interface PresenceResponse {
  user_id: string;
  online: boolean;
  last_active_at: string;
}

export interface Conversation {
  id: string;
  type: string;
  title: string;
  avatar_url: string;
  avatar_urls?: string[];
  last_message?: Message;
  unread_count: number;
  is_typing: boolean;
  created_at?: string;
  swiper_entity_id?: string;
  entity?: EntityResponse;
  /** A block between the two sides locked this chat: history only, no new messages. */
  is_blocked?: boolean;
  /** The signed-in user made the block and can lift it. */
  blocked_by_me?: boolean;
  presence?: PresenceResponse;
}

/** Messages per page (the server gives at most 100). */
export const MESSAGE_PAGE = 50;

/**
 * Older messages added after the loaded ones (both newest first), each once:
 * a page can overlap what a reconnect already fetched.
 */
export function appendOlder(loaded: Message[], older: Message[]): Message[] {
  const have = new Set(loaded.map((m) => m.id));
  return [...loaded, ...older.filter((m) => !have.has(m.id))];
}

export const chatApi = {
  getConversations: async (limit: number = 20, cursor?: string) => {
    const response = await apiClient.get<Conversation[]>('/chat/conversations', {
      params: { limit, cursor },
    });
    return response.data;
  },

  getNewMatches: async (limit: number = 20, cursor?: string) => {
    const response = await apiClient.get<Conversation[]>('/chat/new-matches', {
      params: { limit, cursor },
    });
    return response.data;
  },

  /**
   * A page of a chat's messages, newest first: the latest, or those sent
   * before the message `before`. A page shorter than `limit` is the last.
   */
  getMessages: (conversationId: string, { limit = MESSAGE_PAGE, before }: { limit?: number; before?: string } = {}) =>
    apiClient.get<Message[]>(`/chat/conversations/${conversationId}/messages`, {
      params: { limit, before }
    }),

  getConversationByMatch: (matchId: string) =>
    apiClient.get<Conversation>(`/chat/conversations/match/${matchId}`),

  unmatchUser: async (swiperEntityId: string, targetUserId: string) => {
    const response = await apiClient.post<{ message: string }>(`/swipe/unmatch/${targetUserId}`, null, {
      params: { swiper_entity_id: swiperEntityId }
    });
    return response.data;
  },
};
