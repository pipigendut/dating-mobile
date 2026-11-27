import { useChatStore } from '../useChatStore';
import type { Conversation } from '../../services/api/chat';

// The store imports the API clients; nothing here reaches them.
jest.mock('../../services/api/chat', () => ({ chatApi: {} }));
jest.mock('../../services/api/swipe', () => ({ swipeService: {} }));

const initial = useChatStore.getState();

const conv = (id: string, presence?: Conversation['presence']): Conversation => ({
  id,
  type: 'direct',
  title: id,
  avatar_url: '',
  unread_count: 0,
  is_typing: false,
  presence,
});

beforeEach(() => {
  useChatStore.setState(initial, true);
});

describe('chat presence', () => {
  it('takes presence from the conversations, and drops it when the server stops sending it', () => {
    const { mergePresence } = useChatStore.getState();
    mergePresence([conv('c1', { user_id: 'ayu', online: true, last_active_at: '2026-11-27T10:00:00Z' }), conv('c2')]);
    expect(useChatStore.getState().presence).toEqual({
      c1: { userId: 'ayu', online: true, lastActiveAt: '2026-11-27T10:00:00Z' },
    });

    mergePresence([conv('c1')]);
    expect(useChatStore.getState().presence).toEqual({});
  });

  it('follows PRESENCE events for people the chats show', () => {
    const s = useChatStore.getState();
    s.mergePresence([conv('c1', { user_id: 'ayu', online: true, last_active_at: '2026-11-27T10:00:00Z' })]);

    expect(s.applyPresence({ user_id: 'ayu', online: false, last_active_at: '2026-11-27T11:00:00Z' })).toBe(true);
    expect(useChatStore.getState().presence.c1).toEqual({ userId: 'ayu', online: false, lastActiveAt: '2026-11-27T11:00:00Z' });

    // Hidden now.
    expect(s.applyPresence({ user_id: 'ayu', online: false, last_active_at: null })).toBe(true);
    expect(useChatStore.getState().presence.c1).toBeUndefined();
  });

  it('asks for a refetch when someone no chat shows starts showing', () => {
    expect(useChatStore.getState().applyPresence({ user_id: 'rina', online: true, last_active_at: '2026-11-27T10:00:00Z' })).toBe(false);
    // Someone unknown hiding needs nothing.
    expect(useChatStore.getState().applyPresence({ user_id: 'rina', online: false, last_active_at: null })).toBe(true);
  });

  it('hides presence in a chat a block locks', () => {
    const s = useChatStore.getState();
    useChatStore.setState({ conversations: [conv('c1')] });
    s.mergePresence([conv('c1', { user_id: 'ayu', online: true, last_active_at: '2026-11-27T10:00:00Z' })]);
    s.setConversationBlock('c1', true, false);
    expect(useChatStore.getState().presence.c1).toBeUndefined();
  });

  it('forgets everything when the user hides their own activity', () => {
    const s = useChatStore.getState();
    s.mergePresence([conv('c1', { user_id: 'ayu', online: true, last_active_at: '2026-11-27T10:00:00Z' })]);
    s.clearPresence();
    expect(useChatStore.getState().presence).toEqual({});
  });
});
