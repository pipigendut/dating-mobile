import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';

import { useCandidateQueue } from '../useCandidateQueue';

type Card = { id: string };
type Queue = ReturnType<typeof useCandidateQueue<Card>>;

const batch = (from: number, n: number): Card[] => Array.from({ length: n }, (_, i) => ({ id: `c${from + i}` }));
const ids = (q: Card[]) => q.map((c) => c.id);
const flush = () => act(async () => {
  await Promise.resolve();
  await Promise.resolve();
});

/** Renders the hook and returns a getter for its latest value. */
function mount(fetchBatch: () => Promise<Card[]>, initialKey = 'k1') {
  let current!: Queue;
  function Harness({ resetKey }: { resetKey: string }) {
    current = useCandidateQueue<Card>({ fetchBatch, resetKey, enabled: true });
    return null;
  }
  let renderer!: TestRenderer.ReactTestRenderer;
  act(() => {
    renderer = TestRenderer.create(<Harness resetKey={initialKey} />);
  });
  return {
    get: () => current,
    rekey: (key: string) => act(() => renderer.update(<Harness resetKey={key} />)),
  };
}

describe('useCandidateQueue', () => {
  it('loads a batch, then the next one before the deck runs low', async () => {
    const fetchBatch = jest.fn().mockResolvedValueOnce(batch(0, 10)).mockResolvedValueOnce(batch(10, 10));
    const deck = mount(fetchBatch);
    await flush();
    expect(ids(deck.get().queue)).toEqual(ids(batch(0, 10)));
    expect(fetchBatch).toHaveBeenCalledTimes(1);

    // Swipe until 5 are left: no new request yet.
    for (let i = 0; i < 5; i++) act(() => deck.get().take(`c${i}`));
    await flush();
    expect(fetchBatch).toHaveBeenCalledTimes(1);

    // At 4 left the next batch is asked for, and appended behind them.
    act(() => deck.get().take('c5'));
    await flush();
    expect(fetchBatch).toHaveBeenCalledTimes(2);
    expect(ids(deck.get().queue)).toEqual([...ids(batch(6, 4)), ...ids(batch(10, 10))]);
  });

  it('never brings back a swiped card, and stops asking when nothing new comes', async () => {
    const fetchBatch = jest
      .fn()
      .mockResolvedValueOnce(batch(0, 3))
      // The server repeats c0 (swiped) and c1 (still queued): nothing new.
      .mockResolvedValueOnce(batch(0, 2));
    const deck = mount(fetchBatch);
    await flush();
    act(() => deck.get().take('c0'));
    await flush();
    expect(ids(deck.get().queue)).toEqual(['c1', 'c2']);
    expect(deck.get().exhausted).toBe(true);

    act(() => deck.get().take('c1'));
    await flush();
    expect(fetchBatch).toHaveBeenCalledTimes(2);
  });

  it('puts a card back on top (failed swipe, rewind)', async () => {
    const deck = mount(jest.fn().mockResolvedValue(batch(0, 8)));
    await flush();
    act(() => deck.get().take('c0'));
    act(() => deck.get().putBack({ id: 'c0' }));
    expect(ids(deck.get().queue).slice(0, 2)).toEqual(['c0', 'c1']);
  });

  it('starts over on a new key and drops a batch that belongs to the old deck', async () => {
    let resolveOld!: (c: Card[]) => void;
    const fetchBatch = jest
      .fn()
      .mockImplementationOnce(() => new Promise<Card[]>((r) => (resolveOld = r)))
      .mockResolvedValueOnce(batch(100, 6));
    const deck = mount(fetchBatch);
    deck.rekey('k2');
    await flush();
    resolveOld(batch(0, 6));
    await flush();
    expect(ids(deck.get().queue)).toEqual(ids(batch(100, 6)));
  });

  it('reports a failed load and tries again after the next swipe', async () => {
    const fetchBatch = jest
      .fn()
      .mockResolvedValueOnce(batch(0, 5))
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(batch(5, 5));
    const deck = mount(fetchBatch);
    await flush();
    act(() => deck.get().take('c0')); // 4 left: loads, fails
    await flush();
    expect(deck.get().error).toBe(true);
    expect(fetchBatch).toHaveBeenCalledTimes(2);

    act(() => deck.get().take('c1')); // tries again
    await flush();
    expect(deck.get().error).toBe(false);
    expect(ids(deck.get().queue)).toEqual(['c2', 'c3', 'c4', ...ids(batch(5, 5))]);
  });
});
