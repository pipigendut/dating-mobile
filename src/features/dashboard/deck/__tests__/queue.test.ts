import { mergeBatch, PREFETCH_AT, shouldLoadMore, withCardOnTop, withoutCard } from '../queue';

const cards = (...ids: string[]) => ids.map((id) => ({ id }));
const ids = (q: { id: string }[]) => q.map((c) => c.id);

describe('mergeBatch', () => {
  it('appends new cards after the ones already queued, keeping their order', () => {
    const { queue, added } = mergeBatch(cards('a', 'b'), cards('c', 'd'), new Set());
    expect(ids(queue)).toEqual(['a', 'b', 'c', 'd']);
    expect(added).toBe(2);
  });

  it('skips cards already queued, seen this session, or twice in the batch', () => {
    const { queue, added } = mergeBatch(cards('a', 'b'), cards('b', 'x', 'c', 'c'), new Set(['x']));
    expect(ids(queue)).toEqual(['a', 'b', 'c']);
    expect(added).toBe(1);
  });

  it('reports nothing new, and keeps the same queue object, when the batch adds nothing', () => {
    const q = cards('a');
    const res = mergeBatch(q, cards('a'), new Set());
    expect(res.added).toBe(0);
    expect(res.queue).toBe(q);
  });
});

describe('withoutCard / withCardOnTop', () => {
  it('removes a card wherever it is', () => {
    expect(ids(withoutCard(cards('a', 'b', 'c'), 'b'))).toEqual(['a', 'c']);
  });

  it('puts a card back on top without duplicating it', () => {
    expect(ids(withCardOnTop(cards('b', 'c'), { id: 'a' }))).toEqual(['a', 'b', 'c']);
    expect(ids(withCardOnTop(cards('b', 'a'), { id: 'a' }))).toEqual(['a', 'b']);
  });
});

describe('shouldLoadMore', () => {
  it('loads when few cards are left, unless loading or nothing new is coming', () => {
    expect(shouldLoadMore(PREFETCH_AT, false, false)).toBe(true);
    expect(shouldLoadMore(0, false, false)).toBe(true);
    expect(shouldLoadMore(PREFETCH_AT + 1, false, false)).toBe(false);
    expect(shouldLoadMore(0, true, false)).toBe(false);
    expect(shouldLoadMore(0, false, true)).toBe(false);
  });
});
