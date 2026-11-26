/**
 * The swipe deck's queue, as pure functions so it can be tested apart from
 * the UI. Cards are identified by id, never by position: a batch arriving
 * mid-swipe only appends, so the card under the finger never changes.
 */

/** Load the next batch when this many cards (or fewer) are left. */
export const PREFETCH_AT = 4;

/** How many cards are drawn: the top one and those peeking behind it. */
export const VISIBLE_CARDS = 3;

export interface Identified {
  id: string;
}

/**
 * Appends the cards of a batch that are new: not already queued and not seen
 * this session (swiped, or dropped after a block). Returns the new queue and
 * how many were added; zero added means the server has nothing new for now.
 */
export function mergeBatch<T extends Identified>(
  queue: T[],
  batch: T[],
  seen: ReadonlySet<string>
): { queue: T[]; added: number } {
  const present = new Set(queue.map((c) => c.id));
  const fresh: T[] = [];
  for (const card of batch) {
    if (present.has(card.id) || seen.has(card.id)) continue;
    present.add(card.id);
    fresh.push(card);
  }
  return { queue: fresh.length ? [...queue, ...fresh] : queue, added: fresh.length };
}

/** The queue without the card (wherever it is). */
export function withoutCard<T extends Identified>(queue: T[], id: string): T[] {
  return queue.filter((c) => c.id !== id);
}

/** The queue with the card back on top (a failed swipe, a rewind). */
export function withCardOnTop<T extends Identified>(queue: T[], card: T): T[] {
  return [card, ...queue.filter((c) => c.id !== card.id)];
}

/** Whether to ask the server for more now. */
export function shouldLoadMore(remaining: number, loading: boolean, exhausted: boolean): boolean {
  return !loading && !exhausted && remaining <= PREFETCH_AT;
}
