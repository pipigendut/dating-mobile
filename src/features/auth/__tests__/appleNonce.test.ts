import { createNonceSlot, NONCE_MARGIN_MS, nonceFresh } from '../services/appleNonce';
import type { AppleNonce } from '../../../services/api/auth';

const START = Date.parse('2026-01-01T12:00:00Z');
const TTL = 10 * 60_000;

/** A server handing out n-1, n-2, ... each good for TTL from the clock's now. */
function server() {
  let count = 0;
  const fetchNonce = jest.fn(
    async (): Promise<AppleNonce> => ({ nonce: `n-${++count}`, expires_at: new Date(Date.now() + TTL).toISOString() }),
  );
  return fetchNonce;
}

const flush = () => new Promise<void>((resolve) => jest.requireActual<typeof globalThis>('timers').setImmediate(resolve));

beforeEach(() => {
  jest.useFakeTimers({ now: START });
});

afterEach(() => {
  jest.useRealTimers();
});

describe('nonceFresh', () => {
  const nonce = { nonce: 'n', expires_at: new Date(START + TTL).toISOString() };

  it('is fresh until the margin before its expiry', () => {
    expect(nonceFresh(nonce, START)).toBe(true);
    expect(nonceFresh(nonce, START + TTL - NONCE_MARGIN_MS - 1)).toBe(true);
    expect(nonceFresh(nonce, START + TTL - NONCE_MARGIN_MS)).toBe(false);
    expect(nonceFresh(nonce, START + TTL + 1)).toBe(false);
  });
});

describe('createNonceSlot', () => {
  it('fetches one nonce for every button that asks at once', async () => {
    const fetchNonce = server();
    const slot = createNonceSlot(fetchNonce, jest.fn());
    expect(slot.current()).toBeNull();
    await Promise.all([slot.fill(), slot.fill()]);
    await slot.fill();
    expect(fetchNonce).toHaveBeenCalledTimes(1);
    expect(slot.current()?.nonce).toBe('n-1');
  });

  it('hands each nonce to one attempt, then fetches the next', async () => {
    const fetchNonce = server();
    const slot = createNonceSlot(fetchNonce, jest.fn());
    const listener = jest.fn();
    slot.subscribe(listener);
    await slot.fill();

    expect(slot.take()?.nonce).toBe('n-1');
    expect(slot.current()).toBeNull(); // the button is off until the next one is in
    expect(slot.take()).toBeNull(); // a second click meanwhile gets none
    await flush();
    expect(slot.current()?.nonce).toBe('n-2');
    expect(fetchNonce).toHaveBeenCalledTimes(2);
    expect(listener).toHaveBeenCalled();
  });

  it('replaces a nonce before it gets too old to use', async () => {
    const fetchNonce = server();
    const slot = createNonceSlot(fetchNonce, jest.fn());
    slot.subscribe(jest.fn());
    await slot.fill();

    jest.advanceTimersByTime(TTL - NONCE_MARGIN_MS - 1);
    expect(slot.current()?.nonce).toBe('n-1');
    jest.advanceTimersByTime(1);
    expect(slot.current()).toBeNull();
    await flush();
    expect(slot.current()?.nonce).toBe('n-2');
  });

  it('fetches nothing more once no button shows', async () => {
    const fetchNonce = server();
    const slot = createNonceSlot(fetchNonce, jest.fn());
    const unsubscribe = slot.subscribe(jest.fn());
    await slot.fill();
    unsubscribe();

    expect(slot.take()?.nonce).toBe('n-1');
    jest.advanceTimersByTime(TTL);
    await flush();
    expect(fetchNonce).toHaveBeenCalledTimes(1);
  });

  it('never hands out a stale nonce', async () => {
    const fetchNonce = server();
    const slot = createNonceSlot(fetchNonce, jest.fn());
    await slot.fill();
    // The tab slept: the expiry timer has not run yet.
    jest.setSystemTime(START + TTL);
    expect(slot.take()).toBeNull();
  });

  it('reports a failed fetch and tries again on the next fill', async () => {
    const fetchNonce = jest
      .fn<Promise<AppleNonce>, []>()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce({ nonce: 'n-1', expires_at: new Date(START + TTL).toISOString() });
    const onError = jest.fn();
    const slot = createNonceSlot(fetchNonce, onError);

    await slot.fill();
    expect(onError).toHaveBeenCalledWith(new Error('offline'));
    expect(slot.current()).toBeNull();
    await slot.fill();
    expect(slot.current()?.nonce).toBe('n-1');
  });
});
