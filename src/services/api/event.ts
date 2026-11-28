import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import apiClient from '../../lib/api';

export type EventStatus = 'published' | 'ongoing' | 'ended' | 'cancelled';
export type EventRole = 'organizer' | 'participant' | 'invited';

export interface EventSummary {
  id: string;
  title: string;
  location: string;
  cover_url?: string;
  starts_at: string;
  ends_at: string;
  status: EventStatus;
  primary_color: string;
  secondary_color: string;
}

export interface EventDetail extends EventSummary {
  description: string;
  quota: number;
  max_quota: number;
  participant_count: number;
  my_role: EventRole;
  invite_id?: string;
  organizers: { user_id: string; name: string }[];
}

export interface EventInvitation {
  invite_id: string;
  expires_at: string;
  event: EventSummary;
}

export interface MyEvents {
  invitations: EventInvitation[];
  participating: EventSummary[];
  organizing: EventSummary[];
}

export interface InviteLinkPreview {
  event: EventSummary;
  usable: boolean;
}

export const eventKeys = {
  all: ['events'] as const,
  mine: ['events', 'mine'] as const,
  detail: (id: string) => ['events', 'detail', id] as const,
  link: (token: string) => ['events', 'link', token] as const,
};

export const eventApi = {
  mine: async () => (await apiClient.get<MyEvents>('/events')).data,
  get: async (id: string) => (await apiClient.get<EventDetail>(`/events/${id}`)).data,
  acceptInvite: async (inviteId: string) =>
    (await apiClient.post<{ event_id: string }>(`/event-invites/${inviteId}/accept`)).data,
  declineInvite: (inviteId: string) => apiClient.post(`/event-invites/${inviteId}/decline`),
  previewLink: async (token: string) =>
    (await apiClient.get<InviteLinkPreview>(`/event-invites/links/${encodeURIComponent(token)}`)).data,
  acceptLink: async (token: string) =>
    (await apiClient.post<{ event_id: string }>(`/event-invites/links/${encodeURIComponent(token)}/accept`)).data,
};

/** The user's invitations and events. Refreshed when the app comes back. */
export const useMyEvents = (enabled = true) =>
  useQuery({ queryKey: eventKeys.mine, queryFn: eventApi.mine, enabled, staleTime: 60_000 });

export const useEvent = (id: string) => useQuery({ queryKey: eventKeys.detail(id), queryFn: () => eventApi.get(id) });

export const useInviteLinkPreview = (token: string) =>
  useQuery({ queryKey: eventKeys.link(token), queryFn: () => eventApi.previewLink(token), retry: false });

function useJoin<V>(join: (v: V) => Promise<{ event_id: string }>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: join,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: eventKeys.all }),
  });
}

export const useAcceptEventInvite = () => useJoin(eventApi.acceptInvite);
export const useAcceptInviteLink = () => useJoin(eventApi.acceptLink);

export const useDeclineEventInvite = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: eventApi.declineInvite,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: eventKeys.mine }),
  });
};

/** A message the server gave, or a fallback. */
export function apiMessage(err: any, fallback: string): string {
  return err?.response?.data?.message || fallback;
}

// ---- inside an event ---------------------------------------------------------

export interface EventPersonCard {
  entity_id: string;
  user_id?: string;
  name: string;
  age: number;
  photo_url?: string;
  is_verified: boolean;
}

export interface EventParticipant extends EventPersonCard {
  type: string;
  joined_at: string;
  liked_by_me: boolean;
}

export interface Page<T> {
  items: T[];
  page: number;
  page_size: number;
  total: number;
}

export interface EventMatch {
  match_id: string;
  matched_at: string;
  person: EventPersonCard;
  conversation_id?: string;
  last_message?: string;
  last_message_at?: string;
}

export interface EventProfile {
  entity_id: string;
  profile: {
    id: string;
    full_name: string;
    age: number;
    bio: string;
    height_cm: number;
    location_city?: string;
    verified_at?: string;
    photos?: { id: string; url: string; is_main: boolean }[];
    interests?: { id: string; name: string; icon: string }[];
    languages?: { id: string; name: string; icon: string }[];
  };
  liked_by_me: boolean;
  match?: EventMatch;
}

export interface EventComment {
  id: string;
  parent_id?: string;
  body: string;
  created_at: string;
  author: EventPersonCard;
  can_delete: boolean;
  replies?: EventComment[];
}

export interface EventResult {
  rank: number;
  /** Null for a place whose count the viewer does not see (participants see the first two). */
  likes: number | null;
  person: EventPersonCard;
}

export interface EventResults {
  items: EventResult[];
  total: number;
  mine?: EventResult;
}

export interface OrganizerInvite {
  id: string;
  kind: 'direct' | 'link';
  status: 'pending' | 'accepted' | 'declined' | 'revoked';
  expired: boolean;
  created_at: string;
  expires_at: string;
  invitee?: { user_id: string; name: string };
  used_by?: { user_id: string; name: string };
}

export interface InviteLink {
  invite_id: string;
  url: string;
  token: string;
  expires_at: string;
}

const E = (id: string) => `/events/${id}`;

/** Participants come a page at a time, so large events load as you scroll. */
export const PARTICIPANTS_PAGE = 30;

export const eventInsideApi = {
  participants: async (id: string, page = 1) =>
    (await apiClient.get<Page<EventParticipant>>(`${E(id)}/participants`, { params: { page, page_size: PARTICIPANTS_PAGE } })).data,
  profile: async (id: string, entityId: string) =>
    (await apiClient.get<EventProfile>(`${E(id)}/participants/${entityId}`)).data,
  like: async (id: string, entityId: string) =>
    (await apiClient.post<{ matched: boolean; conversation_id?: string }>(`${E(id)}/participants/${entityId}/like`)).data,
  unlike: (id: string, entityId: string) => apiClient.delete(`${E(id)}/participants/${entityId}/like`),
  matches: async (id: string) => (await apiClient.get<EventMatch[]>(`${E(id)}/matches`)).data,
  comments: async (id: string, entityId: string) =>
    (await apiClient.get<Page<EventComment>>(`${E(id)}/participants/${entityId}/comments`, { params: { page_size: 100 } })).data,
  addComment: async (id: string, entityId: string, body: string, parentId?: string) =>
    (await apiClient.post<EventComment>(`${E(id)}/participants/${entityId}/comments`, { body, parent_id: parentId })).data,
  deleteComment: (id: string, commentId: string) => apiClient.delete(`${E(id)}/comments/${commentId}`),
  reportComment: (id: string, commentId: string, reason: string, details?: string) =>
    apiClient.post(`${E(id)}/comments/${commentId}/report`, { reason, details }),
  results: async (id: string) => (await apiClient.get<EventResults>(`${E(id)}/results`, { params: { page_size: 100 } })).data,

  // Organizers.
  invites: async (id: string) =>
    (await apiClient.get<Page<OrganizerInvite>>(`${E(id)}/invites`, { params: { page_size: 100 } })).data,
  inviteByEmail: async (id: string, email: string) =>
    (await apiClient.post<OrganizerInvite>(`${E(id)}/invites`, { email })).data,
  createLink: async (id: string) => (await apiClient.post<InviteLink>(`${E(id)}/invite-links`)).data,
  revokeInvite: (id: string, inviteId: string) => apiClient.delete(`${E(id)}/invites/${inviteId}`),
  setQuota: (id: string, quota: number) => apiClient.patch(`${E(id)}/quota`, { quota }),
  removeParticipant: (id: string, entityId: string) => apiClient.delete(`${E(id)}/participants/${entityId}`),
  start: (id: string) => apiClient.post(`${E(id)}/start`),
  end: (id: string) => apiClient.post(`${E(id)}/end`),
};

export const insideKeys = {
  participants: (id: string) => ['events', 'detail', id, 'participants'] as const,
  profile: (id: string, entityId: string) => ['events', 'detail', id, 'profile', entityId] as const,
  comments: (id: string, entityId: string) => ['events', 'detail', id, 'comments', entityId] as const,
  matches: (id: string) => ['events', 'detail', id, 'matches'] as const,
  results: (id: string) => ['events', 'detail', id, 'results'] as const,
  invites: (id: string) => ['events', 'detail', id, 'invites'] as const,
};

/** The page after `last`, or undefined when everything is loaded. */
export function nextPageOf<T>(last: Page<T>): number | undefined {
  return last.page * last.page_size < last.total ? last.page + 1 : undefined;
}

/**
 * The people of all loaded pages, in order. Someone joining between two pages
 * shifts the list (newest first), so a person can come twice: keep the first.
 */
export function mergeParticipantPages<T extends { entity_id: string }>(pages: Page<T>[] | undefined): T[] {
  const seen = new Set<string>();
  return (pages?.flatMap((p) => p.items) ?? []).filter((p) =>
    seen.has(p.entity_id) ? false : (seen.add(p.entity_id), true)
  );
}

/** Participants, page by page (fetchNextPage loads more). */
export function useEventParticipants(id: string) {
  const query = useInfiniteQuery({
    queryKey: insideKeys.participants(id),
    queryFn: ({ pageParam }) => eventInsideApi.participants(id, pageParam),
    initialPageParam: 1,
    getNextPageParam: nextPageOf,
  });
  const items = mergeParticipantPages(query.data?.pages);
  const total = query.data?.pages[0]?.total ?? 0;
  return { ...query, items, total };
}
export const useEventProfile = (id: string, entityId: string) =>
  useQuery({ queryKey: insideKeys.profile(id, entityId), queryFn: () => eventInsideApi.profile(id, entityId) });
export const useEventComments = (id: string, entityId: string) =>
  useQuery({ queryKey: insideKeys.comments(id, entityId), queryFn: () => eventInsideApi.comments(id, entityId) });
export const useEventMatches = (id: string, enabled = true) =>
  useQuery({ queryKey: insideKeys.matches(id), queryFn: () => eventInsideApi.matches(id), enabled });
export const useEventResults = (id: string, enabled: boolean) =>
  useQuery({ queryKey: insideKeys.results(id), queryFn: () => eventInsideApi.results(id), enabled });
export const useOrganizerInvites = (id: string, enabled: boolean) =>
  useQuery({ queryKey: insideKeys.invites(id), queryFn: () => eventInsideApi.invites(id), enabled });

/** A change inside the event: refresh everything about it. */
export function useEventMutation<V, R>(id: string, fn: (v: V) => Promise<R>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: eventKeys.detail(id) }),
  });
}
