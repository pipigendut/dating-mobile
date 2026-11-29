import type { AppleNonce } from '../../../services/api/auth';

/**
 * A nonce goes into an Apple request only while this much of its life is
 * left, so the server still knows it when the sign-in comes back.
 */
export const NONCE_MARGIN_MS = 60_000;

/** Whether nonce can still go into an Apple request at now (ms). */
export function nonceFresh(nonce: AppleNonce, now: number): boolean {
  return Date.parse(nonce.expires_at) - NONCE_MARGIN_MS > now;
}

/**
 * The nonce of the web's next Sign in with Apple. Apple's popup must open
 * straight from the click, with no request before it, so the nonce is
 * fetched ahead: when a button subscribes, after each attempt takes it, and
 * when it gets too old to use.
 */
export interface NonceSlot {
  /** The nonce ready for the next request; null while one is being fetched. */
  current(): AppleNonce | null;
  /** Fetches a nonce unless a fresh one is ready or on its way. */
  fill(): Promise<void>;
  /** Hands the ready nonce to one request (null when none is) and fetches the next. */
  take(): AppleNonce | null;
  /** Calls listener whenever current changes. Returns the unsubscribe. */
  subscribe(listener: () => void): () => void;
}

export function createNonceSlot(
  fetchNonce: () => Promise<AppleNonce>,
  onError: (error: unknown) => void,
  now: () => number = Date.now,
): NonceSlot {
  let ready: AppleNonce | null = null;
  let inFlight: Promise<void> | null = null;
  let expiry: ReturnType<typeof setTimeout> | null = null;
  const listeners = new Set<() => void>();

  const set = (nonce: AppleNonce | null) => {
    if (expiry) clearTimeout(expiry);
    expiry = null;
    ready = nonce;
    if (nonce) {
      expiry = setTimeout(() => {
        set(null);
        refill();
      }, Date.parse(nonce.expires_at) - NONCE_MARGIN_MS - now());
    }
    listeners.forEach((listener) => listener());
  };

  // Only while a button shows: nobody else needs a nonce.
  const refill = () => {
    if (listeners.size > 0) void fill();
  };

  const fill = (): Promise<void> => {
    if (ready && nonceFresh(ready, now())) return Promise.resolve();
    if (inFlight) return inFlight;
    if (ready) set(null);
    inFlight = fetchNonce()
      .then((nonce) => set(nonce))
      .catch(onError)
      .finally(() => {
        inFlight = null;
      });
    return inFlight;
  };

  return {
    current: () => ready,
    fill,
    take() {
      const nonce = ready && nonceFresh(ready, now()) ? ready : null;
      set(null);
      refill();
      return nonce;
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
