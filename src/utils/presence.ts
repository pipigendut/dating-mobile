/** What a user sees of someone they chat with. */
export interface Presence {
  userId: string;
  online: boolean;
  lastActiveAt: string;
}

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/**
 * The status line for someone's activity: "Active now", "Active 5m ago", and
 * so on up to a week. Older activity says nothing, like no activity at all.
 */
export function presenceLabel(presence: Presence | undefined, now: number = Date.now()): string | null {
  if (!presence) return null;
  if (presence.online) return 'Active now';
  const at = new Date(presence.lastActiveAt).getTime();
  if (Number.isNaN(at)) return null;
  const ago = Math.max(0, now - at);
  if (ago < MINUTE) return 'Active just now';
  if (ago < HOUR) return `Active ${Math.floor(ago / MINUTE)}m ago`;
  if (ago < DAY) return `Active ${Math.floor(ago / HOUR)}h ago`;
  if (ago < 2 * DAY) return 'Active yesterday';
  if (ago < 7 * DAY) return `Active ${Math.floor(ago / DAY)}d ago`;
  return null;
}
