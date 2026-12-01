/** React Query keys for events and for what is inside an event. */
import { EventListFilter, EventSection, JoinRequestFilter } from './types';

export const eventKeys = {
  all: ['events'] as const,
  overview: ['events', 'overview'] as const,
  list: (section: EventSection, filter: EventListFilter) => ['events', 'list', section, filter] as const,
  cities: ['events', 'cities'] as const,
  code: (code: string) => ['events', 'code', code] as const,
  detail: (id: string) => ['events', 'detail', id] as const,
  share: (token: string) => ['events', 'share', token] as const,
};

export const insideKeys = {
  participants: (id: string) => ['events', 'detail', id, 'participants'] as const,
  profile: (id: string, entityId: string) => ['events', 'detail', id, 'profile', entityId] as const,
  comments: (id: string, entityId: string) => ['events', 'detail', id, 'comments', entityId] as const,
  matches: (id: string) => ['events', 'detail', id, 'matches'] as const,
  chats: (id: string) => ['events', 'detail', id, 'chats'] as const,
  matchPairs: (id: string, q: string) => ['events', 'detail', id, 'match-pairs', q] as const,
  results: (id: string) => ['events', 'detail', id, 'results'] as const,
  invites: (id: string) => ['events', 'detail', id, 'invites'] as const,
  inviteCode: (id: string) => ['events', 'detail', id, 'invite-code'] as const,
  requests: (id: string, filter: JoinRequestFilter) => ['events', 'detail', id, 'requests', filter] as const,
};
