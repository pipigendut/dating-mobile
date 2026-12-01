import type { EventStatus } from '../../services/api/event';

export function formatEventDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

export function formatEventRange(startsAt: string, endsAt: string): string {
  const s = new Date(startsAt);
  const e = new Date(endsAt);
  const sameDay = s.toDateString() === e.toDateString();
  const time = (d: Date) => d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  return sameDay ? `${formatEventDate(startsAt)} – ${time(e)}` : `${formatEventDate(startsAt)} – ${formatEventDate(endsAt)}`;
}

export const STATUS_LABEL: Record<EventStatus, string> = {
  published: 'Coming up',
  ongoing: 'Happening now',
  ended: 'Ended',
  cancelled: 'Cancelled',
};

const DAY = 24 * 60 * 60 * 1000;

/**
 * When an event starts, for its card: "Happening now", "Today 19:00",
 * "Tomorrow 06:00", "In 5 days", "In 3 weeks", "In 2 months"; ended and
 * cancelled ones say so.
 */
export function startsLabel(status: EventStatus, startsAt: string, now = new Date()): string {
  if (status !== 'published') return STATUS_LABEL[status];
  const s = new Date(startsAt);
  const time = s.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  const startOf = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((startOf(s) - startOf(now)) / DAY);
  if (days <= 0) return `Today ${time}`;
  if (days === 1) return `Tomorrow ${time}`;
  if (days < 7) return `In ${days} days`;
  if (days < 60) {
    const weeks = Math.round(days / 7);
    return weeks === 1 ? 'In a week' : `In ${weeks} weeks`;
  }
  return `In ${Math.round(days / 30)} months`;
}
