import { create } from 'zustand';
import { Conversation, Message } from '../services/api/chat';
import { Presence } from '../utils/presence';
import { createConversationsSlice } from './chat/conversationsSlice';
import { createMessagesSlice } from './chat/messagesSlice';
import { createPresenceSlice } from './chat/presenceSlice';

/** A PRESENCE event: no last_active_at means the person hides their activity now. */
export interface PresenceEvent {
  user_id: string;
  online: boolean;
  last_active_at: string | null;
}

export interface ChatState {
  conversations: Conversation[];
  activeConversationId: string | null;
  messages: Record<string, Message[]>; // conversationId -> messages
  typingStatus: Record<string, string>; // conversationId -> initials/name of who is typing
  isLoading: boolean;
  hasMoreMessages: Record<string, boolean>;
  /** Chats whose older messages are being loaded (one page at a time). */
  loadingOlder: Record<string, boolean>;
  newMatches: Conversation[];
  hasMoreMatches: boolean;
  matchesCursor: string | null;
  likesSummary: { count: number; last_photo: string } | null;
  /** The other person's activity, per conversation, where it is shown. */
  presence: Record<string, Presence>;
  error: string | null;
  
  // Actions
  setConversations: (conversations: Conversation[]) => void;
  setActiveConversationId: (id: string | null) => void;
  addMessage: (conversationId: string, message: Message, currentUserId?: string) => void;
  setMessages: (conversationId: string, messages: Message[]) => void;
  setTypingStatus: (conversationId: string, status: string) => void;
  resetUnreadCount: (conversationId: string) => void;
  /** Marks a conversation locked (or unlocked) by a block, in both lists. */
  setConversationBlock: (conversationId: string, isBlocked: boolean, blockedByMe: boolean) => void;
  /** Takes the presence the server sent with these conversations. */
  mergePresence: (conversations: Conversation[]) => void;
  /**
   * Applies a PRESENCE event. Returns false when it names someone none of the
   * known chats shows: they just started showing their activity.
   */
  applyPresence: (event: PresenceEvent) => boolean;
  /** Forgets every presence (the user stopped showing their own). */
  clearPresence: () => void;
  resetChat: () => void;
  
  // Async Thunks (manual implementation with Zustand)
  fetchConversations: () => Promise<void>;
  fetchNewMatches: (reset?: boolean) => Promise<void>;
  fetchLikesSummary: () => Promise<void>;
  /** A chat's latest messages: its first page. */
  fetchMessages: (conversationId: string) => Promise<void>;
  /** The page of messages before the oldest loaded; one at a time, and only while there are more. */
  fetchOlderMessages: (conversationId: string) => Promise<void>;
  /**
   * Fetches a chat's latest messages and merges them into the loaded ones,
   * quietly (no loading state): what arrived while the socket was down.
   */
  syncMessages: (conversationId: string) => Promise<void>;
  refreshMessageMedia: (conversationId: string) => Promise<void>;
  unmatchUser: (targetUserId: string, conversationId: string, swiperEntityId?: string) => Promise<void>;
}

export const useChatStore = create<ChatState>((...a) => ({
  conversations: [],
  activeConversationId: null,
  messages: {},
  typingStatus: {},
  isLoading: false,
  hasMoreMessages: {},
  loadingOlder: {},
  newMatches: [],
  hasMoreMatches: false,
  matchesCursor: null,
  likesSummary: null,
  presence: {},
  error: null,

  ...createConversationsSlice(...a),
  ...createMessagesSlice(...a),
  ...createPresenceSlice(...a),
}));
