/** Chat store actions for the conversation lists: chats, new matches, likes summary, blocks and unmatching. */
import { StateCreator } from 'zustand';
import { Conversation, chatApi } from '../../services/api/chat';
import { swipeService } from '../../services/api/swipe';
import type { ChatState } from '../useChatStore';

export type ConversationsSlice = Pick<
  ChatState,
  | 'setConversations'
  | 'setActiveConversationId'
  | 'resetUnreadCount'
  | 'setConversationBlock'
  | 'resetChat'
  | 'fetchConversations'
  | 'fetchNewMatches'
  | 'fetchLikesSummary'
  | 'unmatchUser'
>;

export const createConversationsSlice: StateCreator<ChatState, [], [], ConversationsSlice> = (set, get) => ({
  setConversations: (conversations) => set({ conversations }),
  
  setActiveConversationId: (id) => set({ activeConversationId: id }),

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
      const { useUserStore } = await import('../useUserStore');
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
      const { useUserStore } = await import('../useUserStore');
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
});
