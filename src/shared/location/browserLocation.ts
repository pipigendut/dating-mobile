/**
 * Location in a browser (the web app and the installed PWA), straight on the
 * Geolocation API. expo-location's web side does not fit Safari: it needs the
 * Permissions API (missing in older iOS and in some installed web apps, where
 * it throws), reads a refusal as "can ask again" though the browser will not
 * ask again, and waits for a position without a time limit.
 */

/** Same meaning as LocationAccess in deviceLocation. */
type Access = 'granted' | 'ask' | 'blocked';

/** How long the browser may take to find the position. */
export const POSITION_TIMEOUT_MS = 15000;
/** A position this recent is good enough: discovery works in kilometres. */
const POSITION_MAX_AGE_MS = 5 * 60 * 1000;

export interface BrowserEnv {
  geolocation?: Geolocation;
  permissions?: Pick<Permissions, 'query'>;
  /** Geolocation needs https (localhost aside). */
  isSecureContext: boolean;
}

export function browserEnv(): BrowserEnv {
  const nav = typeof navigator === 'undefined' ? undefined : navigator;
  return {
    geolocation: nav?.geolocation,
    permissions: nav?.permissions,
    isSecureContext: typeof window !== 'undefined' && window.isSecureContext,
  };
}

/** Why no position came; the same reasons as deviceLocation's LocationError. */
export type PositionFailure = 'blocked' | 'services_off' | 'unavailable';

export class BrowserPositionError extends Error {
  constructor(public readonly reason: PositionFailure) {
    super(reason);
  }
}

/** The position, the way the browser reports it. */
export function readPosition(env: BrowserEnv): Promise<GeolocationCoordinates> {
  return new Promise((resolve, reject) => {
    if (!env.geolocation || !env.isSecureContext) {
      reject(new BrowserPositionError('services_off'));
      return;
    }
    env.geolocation.getCurrentPosition(
      (position) => resolve(position.coords),
      (error) => {
        // PERMISSION_DENIED is also what Safari answers when Location Services
        // are off for Safari websites: either way, only settings can fix it.
        reject(new BrowserPositionError(error.code === error.PERMISSION_DENIED ? 'blocked' : 'unavailable'));
      },
      { enableHighAccuracy: false, timeout: POSITION_TIMEOUT_MS, maximumAge: POSITION_MAX_AGE_MS }
    );
  });
}

/**
 * Whether the page may read the position, without asking. Where the
 * Permissions API is missing or fails (older iOS, some installed web apps),
 * the answer is "ask": asking finds out.
 */
export async function browserAccess(env: BrowserEnv): Promise<Access> {
  try {
    const status = await env.permissions?.query({ name: 'geolocation' });
    if (status?.state === 'granted') return 'granted';
    if (status?.state === 'denied') return 'blocked';
  } catch {
    // Not supported here.
  }
  return 'ask';
}

/**
 * Asks by reading the position, which is what makes a browser show its
 * prompt. Only a refusal is "blocked": when the position just does not come
 * (indoors, a timeout, no Geolocation here), reading it again tells why.
 */
export async function requestBrowserAccess(env: BrowserEnv): Promise<Access> {
  try {
    await readPosition(env);
  } catch (err) {
    if (err instanceof BrowserPositionError && err.reason === 'blocked') return 'blocked';
  }
  return 'granted';
}
