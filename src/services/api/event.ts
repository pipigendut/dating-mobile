import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import apiClient from '../../lib/api';
import { PublicProfile } from '../../shared/types/entity';
import { nextPageOf, Page } from './page';

export type EventStatus = 'published' | 'ongoing' | 'ended' | 'cancelled';
/**
 * visitor: not in the event and not invited, looking at a public event (or a
 * private one opened from its share link); they can request to join.
 */
export type EventRole = 'organizer' | 'participant' | 'invited' | 'visitor';

/** public: listed for everyone, who request to join. private: invitations and the share link. */
export type EventVisibility = 'public' | 'private';

/** Where the user's request to join stands; absent when they can request. */
export interface JoinRequestState {
  status: 'pending' | 'rejected';
  /** When a rejected person can ask again. */
  retry_at?: string;
}

export interface EventSummary {
  id: string;
  title: string;
  location: string;
  cover_url?: string;
  starts_at: string;
  ends_at: string;
  status: EventStatus;
  visibility: EventVisibility;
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
  /** A visitor's request, when pending or rejected within the cooldown. */
  my_request?: JoinRequestState;
  /** Requests waiting for an answer (organizers). */
  pending_requests: number;
  organizers: { user_id: string; name: string }[];
}

export interface PublicEvent {
  event: EventSummary;
  my_request?: JoinRequestState;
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
  /** Public events the user is not in, to request. */
  public: PublicEvent[];
}

export const eventKeys = {
  all: ['events'] as const,
  mine: ['events', 'mine'] as const,
  detail: (id: string) => ['events', 'detail', id] as const,
  share: (token: string) => ['events', 'share', token] as const,
};

export const eventApi = {
  mine: async () => (await apiClient.get<MyEvents>('/events')).data,
  get: async (id: string) => (await apiClient.get<EventDetail>(`/events/${id}`)).data,
  acceptInvite: async (inviteId: string) =>
    (await apiClient.post<{ event_id: string }>(`/event-invites/${inviteId}/accept`)).data,
  declineInvite: (inviteId: string) => apiClient.post(`/event-invites/${inviteId}/decline`),
  /** The event a share link leads to, as the user sees it (a visitor when not in it). */
  previewShare: async (token: string) =>
    (await apiClient.get<EventDetail>(`/event-invites/links/${encodeURIComponent(token)}`)).data,
  requestByShare: async (token: string) =>
    (await apiClient.post<JoinRequestState>(`/event-invites/links/${encodeURIComponent(token)}/request`)).data,
  /** Asks to join a public event; its organizers approve or reject. */
  request: async (id: string) => (await apiClient.post<JoinRequestState>(`/events/${id}/requests`)).data,
  cancelRequest: (id: string) => apiClient.delete(`/events/${id}/requests`),
};

/** The user's invitations and events. Refreshed when the app comes back. */
export const useMyEvents = (enabled = true) =>
  useQuery({ queryKey: eventKeys.mine, queryFn: eventApi.mine, enabled, staleTime: 60_000 });

export const useEvent = (id: string) => useQuery({ queryKey: eventKeys.detail(id), queryFn: () => eventApi.get(id) });

export const useShareLinkPreview = (token: string) =>
  useQuery({ queryKey: eventKeys.share(token), queryFn: () => eventApi.previewShare(token), retry: false });

/** A change to the user's request to join: refresh every event view. */
function useRequestMutation<V>(fn: (v: V) => Promise<unknown>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: eventKeys.all }),
  });
}
export const useRequestToJoin = () => useRequestMutation(eventApi.request);
export const useCancelRequest = () => useRequestMutation(eventApi.cancelRequest);
export const useRequestByShareLink = () => useRequestMutation(eventApi.requestByShare);

/** The time of day (or date, when not today) a rejected person can ask again. */
export function retryLabel(iso: string): string {
  const at = new Date(iso);
  const today = at.toDateString() === new Date().toDateString();
  return today
    ? at.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
    : at.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

function useJoin<V>(join: (v: V) => Promise<{ event_id: string }>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: join,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: eventKeys.all }),
  });
}

export const useAcceptEventInvite = () => useJoin(eventApi.acceptInvite);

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
  profile: PublicProfile;
  liked_by_me: boolean;
  /** Your chat with them, if you have one. */
  conversation_id?: string;
  /** You matched: only once the event has ended (matches are a surprise until then). */
  match?: EventMatch;
}

/** One of your chats in an event: with anyone taking part, no match needed. */
export interface EventChat {
  conversation_id: string;
  person: EventPersonCard;
  last_message?: string;
  last_message_at?: string;
  /** You matched (only once the event has ended). */
  matched: boolean;
  /** You can write: the event runs, or it ended and you matched. */
  open: boolean;
}

/** A match, for the organizers. */
export interface EventMatchPair {
  match_id: string;
  matched_at: string;
  a: EventPersonCard;
  b: EventPersonCard;
}

export interface EventMatchPairPage extends Page<EventMatchPair> {
  /** Matches in the whole event. */
  matches: number;
  /** Participants with at least one match. */
  with_match: number;
  participants: number;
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

/** An organizer inviting one account by its username. */
export interface OrganizerInvite {
  id: string;
  status: 'pending' | 'accepted' | 'declined' | 'revoked';
  expired: boolean;
  created_at: string;
  expires_at: string;
  invitee?: { user_id: string; name: string };
}

/** A pending request to join, as organizers see it (with the requester's @username). */
export interface JoinRequest {
  id: string;
  created_at: string;
  via: 'list' | 'link';
  user_id: string;
  entity_id: string;
  name: string;
  username: string;
  age: number;
  gender?: { name: string; icon: string };
  photo_url?: string;
  is_verified: boolean;
}

export interface JoinRequestFilter {
  q?: string;
  min_age?: number;
  max_age?: number;
  gender?: string;
}

export interface RequestDecision {
  approved: number;
  rejected: number;
  /** Approvals left pending: the event was full. */
  full: number;
}

const E = (id: string) => `/events/${id}`;

/** Participants come a page at a time, so large events load as you scroll. */
export const PARTICIPANTS_PAGE = 30;

export const eventInsideApi = {
  participants: async (id: string, page = 1) =>
    (await apiClient.get<Page<EventParticipant>>(`${E(id)}/participants`, { params: { page, page_size: PARTICIPANTS_PAGE } })).data,
  profile: async (id: string, entityId: string) =>
    (await apiClient.get<EventProfile>(`${E(id)}/participants/${entityId}`)).data,
  /** The answer never says whether it made a match: that is revealed when the event ends. */
  like: (id: string, entityId: string) => apiClient.post(`${E(id)}/participants/${entityId}/like`),
  unlike: (id: string, entityId: string) => apiClient.delete(`${E(id)}/participants/${entityId}/like`),
  /** Empty until the event ends. */
  matches: async (id: string) => (await apiClient.get<EventMatch[]>(`${E(id)}/matches`)).data,
  chats: async (id: string) => (await apiClient.get<EventChat[]>(`${E(id)}/chats`)).data,
  /** Your chat with a participant, started if needed. */
  openChat: async (id: string, entityId: string) =>
    (await apiClient.post<{ conversation_id: string }>(`${E(id)}/participants/${entityId}/chat`)).data,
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
  /** Invites the account with this username (normalized); 404 when there is none. */
  inviteByUsername: async (id: string, username: string) =>
    (await apiClient.post<OrganizerInvite>(`${E(id)}/invites`, { username })).data,
  /** The event's share link (made on first use): whoever opens it can request to join. */
  shareLink: async (id: string) => (await apiClient.get<{ url: string }>(`${E(id)}/share-link`)).data,
  /** A new share link; the old one stops working. */
  newShareLink: async (id: string) => (await apiClient.post<{ url: string }>(`${E(id)}/share-link`)).data,
  requests: async (id: string, filter: JoinRequestFilter) =>
    (await apiClient.get<Page<JoinRequest>>(`${E(id)}/requests`, { params: { ...filter, page_size: 100 } })).data,
  decideRequests: async (id: string, requestIds: string[], approve: boolean) =>
    (await apiClient.post<RequestDecision>(`${E(id)}/requests/decide`, { request_ids: requestIds, approve })).data,
  revokeInvite: (id: string, inviteId: string) => apiClient.delete(`${E(id)}/invites/${inviteId}`),
  setQuota: (id: string, quota: number) => apiClient.patch(`${E(id)}/quota`, { quota }),
  removeParticipant: (id: string, entityId: string) => apiClient.delete(`${E(id)}/participants/${entityId}`),
  start: (id: string) => apiClient.post(`${E(id)}/start`),
  end: (id: string) => apiClient.post(`${E(id)}/end`),
  /** Every match in the event, with totals; q matches either name. */
  matchPairs: async (id: string, q: string, page = 1) =>
    (await apiClient.get<EventMatchPairPage>(`${E(id)}/match-pairs`, { params: { q: q || undefined, page, page_size: 30 } })).data,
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
  shareLink: (id: string) => ['events', 'detail', id, 'share-link'] as const,
  requests: (id: string, filter: JoinRequestFilter) => ['events', 'detail', id, 'requests', filter] as const,
};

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
export const useEventChats = (id: string) =>
  useQuery({ queryKey: insideKeys.chats(id), queryFn: () => eventInsideApi.chats(id) });
/** The event's matches for organizers, page by page. */
export function useMatchPairs(id: string, q: string, enabled = true) {
  return useInfiniteQuery({
    queryKey: insideKeys.matchPairs(id, q),
    queryFn: ({ pageParam }) => eventInsideApi.matchPairs(id, q, pageParam),
    initialPageParam: 1,
    getNextPageParam: nextPageOf,
    enabled,
  });
}
export const useEventResults = (id: string, enabled: boolean) =>
  useQuery({ queryKey: insideKeys.results(id), queryFn: () => eventInsideApi.results(id), enabled });
export const useOrganizerInvites = (id: string, enabled: boolean) =>
  useQuery({ queryKey: insideKeys.invites(id), queryFn: () => eventInsideApi.invites(id), enabled });
export const useShareLink = (id: string, enabled: boolean) =>
  useQuery({ queryKey: insideKeys.shareLink(id), queryFn: () => eventInsideApi.shareLink(id), enabled });
export const useJoinRequests = (id: string, filter: JoinRequestFilter, enabled: boolean) =>
  useQuery({ queryKey: insideKeys.requests(id, filter), queryFn: () => eventInsideApi.requests(id, filter), enabled });

/** A change inside the event: refresh everything about it. */
export function useEventMutation<V, R>(id: string, fn: (v: V) => Promise<R>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: eventKeys.detail(id) }),
  });
}
