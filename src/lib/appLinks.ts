import { Platform } from 'react-native';

import { required } from './env';

/**
 * The web app's address. A shared link is an https link on it: it opens the
 * installed app (Universal Links, App Links) and otherwise the same page in
 * the web app. swipee:// links open the app too.
 */
export const WEB_URL = required('EXPO_PUBLIC_WEB_URL', process.env.EXPO_PUBLIC_WEB_URL).replace(/\/+$/, '');

/** A page a link opens. The paths are listed in app-identity.js. */
export type AppLink =
  | { kind: 'event_invite'; token: string }
  | { kind: 'group_invite'; token: string }
  | { kind: 'events' }
  | { kind: 'event'; eventId: string }
  | { kind: 'redeem'; code?: string }
  /** The user's subscription page, e.g. from the email reminding them it ends. */
  | { kind: 'subscription' }
  /** An order, e.g. where the payment provider sends the user back after paying. */
  | { kind: 'order'; uuid: string };

const LINK = /^(?:swipee:\/\/|https?:\/\/([^/?#]+)\/)([^?#]*)(?:\?([^#]*))?/i;
const TOKEN = '([A-Za-z0-9_-]+)';
const UUID = '([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})';

const ROUTES: [RegExp, (m: RegExpExecArray, query: URLSearchParamsLike) => AppLink][] = [
  [new RegExp(`^event-invite/${TOKEN}$`), (m) => ({ kind: 'event_invite', token: m[1] })],
  [new RegExp(`^invite/${TOKEN}$`), (m) => ({ kind: 'group_invite', token: m[1] })],
  [/^events$/, () => ({ kind: 'events' })],
  [new RegExp(`^events/${UUID}$`, 'i'), (m) => ({ kind: 'event', eventId: m[1].toLowerCase() })],
  [/^redeem$/, (_, query) => ({ kind: 'redeem', code: query.get('code') || undefined })],
  [/^subscription$/, () => ({ kind: 'subscription' })],
  [new RegExp(`^payments/${UUID}$`, 'i'), (m) => ({ kind: 'order', uuid: m[1].toLowerCase() })],
];

interface URLSearchParamsLike {
  get(name: string): string | null;
}

function parseQuery(query: string | undefined): URLSearchParamsLike {
  const values = new Map<string, string>();
  for (const pair of (query ?? '').split('&')) {
    const [key, value = ''] = pair.split('=');
    if (!key) continue;
    try {
      values.set(decodeURIComponent(key), decodeURIComponent(value.replace(/\+/g, ' ')));
    } catch {
      // A malformed escape: leave that pair out.
    }
  }
  return { get: (name) => values.get(name) ?? null };
}

/** Hosts whose https links are the app's: the web app, and in the browser the page's own. */
function isOwnHost(host: string): boolean {
  const own = [WEB_URL.replace(/^https?:\/\//i, '')];
  if (Platform.OS === 'web' && typeof location !== 'undefined') own.push(location.host);
  return own.some((h) => h.toLowerCase() === host.toLowerCase());
}

/** The page url opens, or null for a link that is not the app's or not known to this version. */
export function parseAppLink(url: string | null | undefined): AppLink | null {
  const m = url ? LINK.exec(url) : null;
  if (!m) return null;
  const [, host, rawPath, query] = m;
  if (host !== undefined && !isOwnHost(host)) return null;
  const path = rawPath.replace(/\/+$/, '');
  for (const [pattern, build] of ROUTES) {
    const match = pattern.exec(path);
    if (match) return build(match, parseQuery(query));
  }
  return null;
}
