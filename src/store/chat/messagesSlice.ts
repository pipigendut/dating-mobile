/** Chat store actions for messages: adding, loading, paging back, syncing and refreshing attachment URLs. */
import { StateCreator } from 'zustand';
import { MESSAGE_PAGE, Message, appendOlder, chatApi } from '../../services/api/chat';
import type { ChatState } from '../useChatStore';

export type MessagesSlice = Pick<
  ChatState,
  'addMessage' | 'setMessages' | 'fetchMessages' | 'fetchOlderMessages' | 'syncMessages' | 'refreshMessageMedia'
>;

export const createMessagesSlice: StateCreator<ChatState, [], [], MessagesSlice> = (set, get) => ({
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
});
