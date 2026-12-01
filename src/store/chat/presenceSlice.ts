/** Chat store actions for the other person's typing and activity (presence). */
import { StateCreator } from 'zustand';
import { Presence } from '../../utils/presence';
import type { ChatState } from '../useChatStore';

export type PresenceSlice = Pick<ChatState, 'setTypingStatus' | 'mergePresence' | 'applyPresence' | 'clearPresence'>;

export const createPresenceSlice: StateCreator<ChatState, [], [], PresenceSlice> = (set, get) => ({
  setTypingStatus: (conversationId: string, status) => set((state) => ({
    typingStatus: { ...state.typingStatus, [conversationId]: status }
  })),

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
});
