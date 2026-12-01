import { useChatStore } from '../useChatStore';
import { MESSAGE_PAGE, chatApi } from '../../services/api/chat';
import type { Message } from '../../services/api/chat';

// The API client needs the env; the calls are faked below.
jest.mock('../../lib/api', () => ({ __esModule: true, default: {} }));
jest.mock('../../services/api/chat', () => {
  const actual = jest.requireActual('../../services/api/chat');
  return { ...actual, chatApi: { getMessages: jest.fn() } };
});
jest.mock('../../services/api/swipe', () => ({ swipeService: {} }));

const getMessages = chatApi.getMessages as jest.Mock;
const initial = useChatStore.getState();

const msg = (id: string): Message => ({ id, conversation_id: 'c1', sender_id: 'u', content: id, type: 'text', created_at: '2026-12-01T00:00:00Z' }) as Message;
const page = (from: number, n: number) => Array.from({ length: n }, (_, i) => msg(`m${from - i}`));

beforeEach(() => {
  useChatStore.setState(initial, true);
  getMessages.mockReset();
});

describe('chat message pages', () => {
  it('loads older pages before the oldest message, one request at a time, each message once', async () => {
    getMessages.mockResolvedValueOnce({ data: page(100, MESSAGE_PAGE) });
    await useChatStore.getState().fetchMessages('c1');
    expect(getMessages).toHaveBeenLastCalledWith('c1');

    // The next page overlaps one message the chat already has.
    let resolve!: (v: unknown) => void;
    getMessages.mockReturnValueOnce(new Promise((r) => (resolve = r)));
    const first = useChatStore.getState().fetchOlderMessages('c1');
    const second = useChatStore.getState().fetchOlderMessages('c1'); // ignored while the first runs
    resolve({ data: page(51, 10) });
    await Promise.all([first, second]);

    expect(getMessages).toHaveBeenCalledTimes(2);
    expect(getMessages).toHaveBeenLastCalledWith('c1', { before: 'm51' });
    const ids = useChatStore.getState().messages.c1.map((m) => m.id);
    expect(ids).toHaveLength(MESSAGE_PAGE + 9);
    expect(new Set(ids).size).toBe(ids.length);

    // A short page was the last: no more requests.
    await useChatStore.getState().fetchOlderMessages('c1');
    expect(getMessages).toHaveBeenCalledTimes(2);
  });
});
