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
