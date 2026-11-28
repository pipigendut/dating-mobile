/** Where an announcement's button leads. */
export type AnnouncementTarget =
  | { kind: 'url'; url: string }
  | { kind: 'events' }
  | { kind: 'event'; eventId: string }
  | { kind: 'plans' }
  | { kind: 'likes' }
  | { kind: 'redeem' }
  | { kind: 'profile' };

const SCREENS = {
  'app://events': { kind: 'events' },
  'app://plans': { kind: 'plans' },
  'app://likes': { kind: 'likes' },
  'app://redeem': { kind: 'redeem' },
  'app://profile': { kind: 'profile' },
} as const satisfies Record<string, AnnouncementTarget>;

const EVENT = /^app:\/\/event\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;
const HTTPS = /^https:\/\/[^\s/?#]+\.[^\s/?#]+(?:[/?#]\S*)?$/i;

/**
 * Parses a cta_target. Null for anything this app version does not know, so
 * the button is left out instead of leading somewhere wrong.
 */
export function parseAnnouncementTarget(target: string | null | undefined): AnnouncementTarget | null {
  if (!target) return null;
  if (Object.hasOwn(SCREENS, target)) return SCREENS[target as keyof typeof SCREENS];
  const event = EVENT.exec(target);
  if (event) return { kind: 'event', eventId: event[1] };
  if (HTTPS.test(target)) return { kind: 'url', url: target };
  return null;
}
