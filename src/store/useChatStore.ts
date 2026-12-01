import { create } from 'zustand';
import { Conversation, MESSAGE_PAGE, Message, appendOlder, chatApi } from '../services/api/chat';
import { swipeService } from '../services/api/swipe';
import { Presence } from '../utils/presence';

/** A PRESENCE event: no last_active_at means the person hides their activity now. */
export interface PresenceEvent {
  user_id: string;
  online: boolean;
  last_active_at: string | null;
}

interface ChatState {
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

export const useChatStore = create<ChatState>((set, get) => ({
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

  setConversations: (conversations) => set({ conversations }),
  
  setActiveConversationId: (id) => set({ activeConversationId: id }),

  addMessage: (conversationId, message, currentUserId) => set((state) => {
    const existingMessages = state.messages[conversationId] || [];
    // Prevent duplicates by checking ID
    if (existingMessages.find(m => m.id === message.id)) return state;
    
    const updatedMessages = [message, ...existingMessages]; // Assuming latest first
    
    // Also update last message and unread count in conversation list
    const updatedConversations = state.conversations.map(conv => {
      if (conv.id === conversationId) {
        // Increment unread count if message is from other user
        const isFromOther = currentUserId && message.sender_id !== currentUserId;
        // Only increment if we are not actively viewing this conversation
        const isNotActive = state.activeConversationId !== conversationId;
        
        return { 
          ...conv, 
          last_message: message,
          unread_count: (isFromOther && isNotActive) ? (conv.unread_count || 0) + 1 : (conv.unread_count || 0)
        };
      }
      return conv;
    });

    return {
      messages: { ...state.messages, [conversationId]: updatedMessages },
      conversations: updatedConversations
    };
  }),

  setMessages: (conversationId, messages) => set((state) => ({
    messages: { ...state.messages, [conversationId]: messages }
  })),

  setTypingStatus: (conversationId: string, status) => set((state) => ({
    typingStatus: { ...state.typingStatus, [conversationId]: status }
  })),

  resetUnreadCount: (conversationId) => set((state) => ({
    conversations: state.conversations.map(conv => 
      conv.id === conversationId ? { ...conv, unread_count: 0 } : conv
    )
  })),

  setConversationBlock: (conversationId, isBlocked, blockedByMe) => set((state) => {
    const apply = (c: Conversation) =>
      c.id === conversationId ? { ...c, is_blocked: isBlocked, blocked_by_me: blockedByMe } : c;
    const presence = { ...state.presence };
    // A block hides activity both ways.
    if (isBlocked) delete presence[conversationId];
    return { conversations: state.conversations.map(apply), newMatches: state.newMatches.map(apply), presence };
  }),

  mergePresence: (conversations) => set((state) => {
    const presence = { ...state.presence };
    for (const c of conversations) {
      if (c.presence) {
        presence[c.id] = { userId: c.presence.user_id, online: c.presence.online, lastActiveAt: c.presence.last_active_at };
      } else {
        delete presence[c.id];
      }
    }
    return { presence };
  }),

  applyPresence: (event) => {
    const entries = Object.entries(get().presence).filter(([, p]) => p.userId === event.user_id);
    if (!event.last_active_at) {
      if (entries.length === 0) return true;
      set((state) => {
        const presence = { ...state.presence };
        for (const [id] of entries) delete presence[id];
        return { presence };
      });
      return true;
    }
    if (entries.length === 0) return false;
    const next: Presence = { userId: event.user_id, online: event.online, lastActiveAt: event.last_active_at };
    set((state) => {
      const presence = { ...state.presence };
      for (const [id] of entries) presence[id] = next;
      return { presence };
    });
    return true;
  },

  clearPresence: () => set({ presence: {} }),

  resetChat: () => set({ 
    conversations: [], 
    activeConversationId: null, 
    messages: {}, 
    hasMoreMessages: {},
    loadingOlder: {},
    typingStatus: {}, 
    presence: {},
    isLoading: false, 
    error: null 
  }),

  fetchConversations: async () => {
    set({ isLoading: true, error: null });
    try {
      const data = await chatApi.getConversations();
      set({ conversations: data, isLoading: false });
      get().mergePresence(data);
      
      // Also fetch new interactions (background)
      get().fetchNewMatches(true);
      get().fetchLikesSummary();
    } catch (error: any) {
      console.error('Failed to fetch conversations:', error);
      set({ error: error.message || 'Failed to fetch conversations', isLoading: false });
    }
  },

  fetchNewMatches: async (reset = false) => {
    try {
      const currentCursor = reset ? undefined : get().matchesCursor || undefined;
      const data = await chatApi.getNewMatches(20, currentCursor);
      get().mergePresence(data);
      
      set((state) => {
        const sorted = data.sort((a, b) => {
          const timeA = a.created_at ? new Date(a.created_at).getTime() : 0;
          const timeB = b.created_at ? new Date(b.created_at).getTime() : 0;
          return timeB - timeA;
        });

        const newMatches = reset ? sorted : [...state.newMatches, ...sorted];
        const lastMatch = sorted[sorted.length - 1];
        
        return {
          newMatches,
          hasMoreMatches: sorted.length === 20,
          matchesCursor: lastMatch?.created_at || null
        };
      });
    } catch (error) {
      console.error('Failed to fetch new matches:', error);
    }
  },

  fetchLikesSummary: async () => {
    try {
      const { useUserStore } = await import('./useUserStore');
      const entityId = useUserStore.getState().userData.entityId;
      if (!entityId) return;

      const data = await swipeService.getLikesSummary();
      set({ likesSummary: data });
    } catch (error) {
      console.error('Failed to fetch likes summary:', error);
    }
  },

  unmatchUser: async (targetUserId, conversationId, swiperEntityId) => {
    console.log('[useChatStore] unmatchUser called:', { targetUserId, conversationId, swiperEntityId });
    try {
      const { useUserStore } = await import('./useUserStore');
      const finalSwiperEntityId = swiperEntityId || useUserStore.getState().userData.entityId;
      console.log('[useChatStore] Swiper entity ID:', finalSwiperEntityId);
      if (!finalSwiperEntityId) throw new Error('No swiper entity ID');

      await chatApi.unmatchUser(finalSwiperEntityId, targetUserId);
      console.log('[useChatStore] unmatchUser API success');

      // Remove conversation directly from local state to update UI immediately
      set((state) => {
        const updatedConversations = state.conversations.filter(c => c.id !== conversationId);
        
        // Remove locally stored messages for this conversation
        const newMessages = { ...state.messages };
        delete newMessages[conversationId];

        return {
          conversations: updatedConversations,
          messages: newMessages,
          activeConversationId: state.activeConversationId === conversationId ? null : state.activeConversationId
        };
      });
    } catch (error) {
      console.error('[useChatStore] Failed to unmatch user:', error);
      throw error;
    }
  },

  fetchMessages: async (conversationId) => {
    set({ isLoading: true, error: null });
    try {
      const { data } = await chatApi.getMessages(conversationId);
      set((state) => ({
        messages: { ...state.messages, [conversationId]: data },
        hasMoreMessages: { ...state.hasMoreMessages, [conversationId]: data.length === MESSAGE_PAGE },
        isLoading: false,
      }));
    } catch (error: any) {
      console.error('Failed to fetch messages:', error);
      set({ error: error.message || 'Failed to fetch messages', isLoading: false });
    }
  },

  fetchOlderMessages: async (conversationId) => {
    const state = get();
    const loaded = state.messages[conversationId] || [];
    if (state.loadingOlder[conversationId] || state.hasMoreMessages[conversationId] === false || loaded.length === 0) return;
    set((s) => ({ loadingOlder: { ...s.loadingOlder, [conversationId]: true } }));
    try {
      const { data } = await chatApi.getMessages(conversationId, { before: loaded[loaded.length - 1].id });
      set((s) => ({
        messages: { ...s.messages, [conversationId]: appendOlder(s.messages[conversationId] || [], data) },
        hasMoreMessages: { ...s.hasMoreMessages, [conversationId]: data.length === MESSAGE_PAGE },
      }));
    } catch (error) {
      console.error('Failed to load older messages:', error);
    } finally {
      set((s) => ({ loadingOlder: { ...s.loadingOlder, [conversationId]: false } }));
    }
  },

  syncMessages: async (conversationId) => {
    try {
      const { data } = await chatApi.getMessages(conversationId);
      if (!data.length) return;
      set((state) => {
        // Newest first. Keep the older messages already loaded below them.
        const latest = new Set(data.map((m) => m.id));
        const oldest = data[data.length - 1].created_at;
        const older = (state.messages[conversationId] || []).filter((m) => !latest.has(m.id) && m.created_at < oldest);
        return { messages: { ...state.messages, [conversationId]: [...data, ...older] } };
      });
    } catch (error) {
      console.error('Failed to sync messages:', error);
    }
  },

  // Private attachments are served through signed URLs that expire. This
  // fetches fresh ones for the messages already on screen and patches them in
  // place, leaving the loaded list (and scroll position) as it is.
  refreshMessageMedia: async (conversationId) => {
    const loaded = get().messages[conversationId] || [];
    if (loaded.length === 0) return;
    try {
      // Page back until the oldest loaded message (a few pages at most).
      const oldest = loaded[loaded.length - 1].id;
      const data: Message[] = [];
      let before: string | undefined;
      for (let page = 0; page < 5; page++) {
        const { data: got } = await chatApi.getMessages(conversationId, { limit: 100, before });
        data.push(...got);
        if (got.length < 100 || got.some((m) => m.id === oldest)) break;
        before = got[got.length - 1].id;
      }
      const freshMedia = new Map(data.filter((m) => m.media).map((m) => [m.id, m.media]));
      if (freshMedia.size === 0) return;

      set((state) => ({
        messages: {
          ...state.messages,
          [conversationId]: (state.messages[conversationId] || []).map((m) =>
            freshMedia.has(m.id) ? { ...m, media: freshMedia.get(m.id) } : m
          ),
        },
      }));
    } catch (error) {
      console.error('Failed to refresh attachment URLs:', error);
    }
  },
}));
