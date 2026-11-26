import { useCallback, useEffect, useRef, useState } from 'react';
import { Image } from 'react-native';

import { Identified, VISIBLE_CARDS, mergeBatch, shouldLoadMore, withCardOnTop, withoutCard } from './queue';

/** How many cards beyond the visible ones get their main photo prefetched. */
const PREFETCH_PHOTOS = 4;

interface Options<T> {
  /** Fetches one batch of candidates from the server. */
  fetchBatch: () => Promise<T[]>;
  /** Changing it starts a new deck (another swiper, other filters). */
  resetKey: string;
  /** False until the deck can load (e.g. no swiper yet). */
  enabled: boolean;
  /** The photo to prefetch for a card. */
  photoOf?: (card: T) => string | undefined;
}

/**
 * The cards of a swipe deck. It loads the next batch before the deck runs
 * low, so there are always cards behind the top one while the server has
 * any, and it never reorders cards already shown.
 */
export function useCandidateQueue<T extends Identified>({ fetchBatch, resetKey, enabled, photoOf }: Options<T>) {
  const [queue, setQueue] = useState<T[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  // The server had nothing new last time: stop asking until a refresh.
  const [exhausted, setExhausted] = useState(false);

  const seen = useRef(new Set<string>());
  const queueRef = useRef<T[]>([]);
  const loadingRef = useRef(false);
  // Bumped on reset: a batch from an older deck is dropped.
  const generation = useRef(0);
  const fetchRef = useRef(fetchBatch);
  fetchRef.current = fetchBatch;

  const commit = useCallback((next: T[]) => {
    queueRef.current = next;
    setQueue(next);
  }, []);

  const loadMore = useCallback(async () => {
    if (loadingRef.current) return;
    const gen = generation.current;
    loadingRef.current = true;
    setLoading(true);
    setError(false);
    try {
      const batch = await fetchRef.current();
      if (gen !== generation.current) return;
      const { queue: next, added } = mergeBatch(queueRef.current, batch, seen.current);
      commit(next);
      setExhausted(added === 0);
    } catch {
      if (gen === generation.current) setError(true);
    } finally {
      if (gen === generation.current) {
        loadingRef.current = false;
        setLoading(false);
      }
    }
  }, [commit]);

  const reset = useCallback(() => {
    generation.current += 1;
    loadingRef.current = false;
    seen.current = new Set();
    commit([]);
    setExhausted(false);
    setError(false);
    setLoading(false);
  }, [commit]);

  // A new deck: start over.
  useEffect(() => {
    reset();
    if (enabled) loadMore();
  }, [resetKey, enabled, reset, loadMore]);

  // Keep the deck topped up.
  useEffect(() => {
    if (enabled && !error && shouldLoadMore(queue.length, loading, exhausted)) loadMore();
  }, [enabled, error, queue.length, loading, exhausted, loadMore]);

  // Warm the photos of the cards coming next.
  useEffect(() => {
    if (!photoOf) return;
    for (const card of queue.slice(VISIBLE_CARDS, VISIBLE_CARDS + PREFETCH_PHOTOS)) {
      const url = photoOf(card);
      if (url) Image.prefetch(url).catch(() => undefined);
    }
  }, [queue, photoOf]);

  /** The card leaves the deck (swiped, or dropped after a block). */
  const take = useCallback(
    (id: string) => {
      seen.current.add(id);
      commit(withoutCard(queueRef.current, id));
      // A failed load is tried again on the next swipe.
      setError(false);
    },
    [commit]
  );

  /** The card comes back on top (its swipe failed, or a rewind). */
  const putBack = useCallback(
    (card: T) => {
      seen.current.delete(card.id);
      commit(withCardOnTop(queueRef.current, card));
    },
    [commit]
  );

  /** Start over with fresh candidates. */
  const refresh = useCallback(() => {
    reset();
    if (enabled) loadMore();
  }, [reset, loadMore, enabled]);

  return { queue, loading, error, exhausted, take, putBack, refresh };
}
