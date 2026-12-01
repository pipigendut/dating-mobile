/** The plain event API clients: the Events screen and joining, then inside an event. */
import apiClient from '../../../lib/api';
import { Page } from '../page';
import {
  EventChat,
  EventComment,
  EventDetail,
  EventListFilter,
  EventListItem,
  EventMatch,
  EventMatchPairPage,
  EventParticipant,
  EventProfile,
  EventResults,
  EventSection,
  EventsOverview,
  JoinRequest,
  JoinRequestFilter,
  JoinRequestState,
  OrganizerInvite,
  RequestDecision,
} from './types';

export const eventApi = {
  overview: async () => (await apiClient.get<EventsOverview>('/events')).data,
  /** One section, a page at a time (See all). */
  list: async (section: EventSection, filter: EventListFilter, page: number) =>
    (
      await apiClient.get<Page<EventListItem>>('/events/list', {
        params: {
          section,
          page,
          page_size: EVENTS_PAGE,
          q: filter.q || undefined,
          when: filter.when || undefined,
          city: filter.city || undefined,
          places_left: filter.places_left || undefined,
          role: filter.role,
          day_end: filter.when === 'today' ? endOfToday() : undefined,
        },
      })
    ).data,
  cities: async () => (await apiClient.get<string[]>('/events/cities')).data,
  /** The event an invite code leads to, as you see it (a visitor when not in it); 404 when no event has it. */
  previewCode: async (code: string) =>
    (await apiClient.get<EventDetail>(`/event-codes/${encodeURIComponent(code)}`)).data,
  requestByCode: async (code: string) =>
    (await apiClient.post<JoinRequestState>(`/event-codes/${encodeURIComponent(code)}/request`)).data,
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

/** See all pages load this many at a time. */
export const EVENTS_PAGE = 20;

/** When today ends on this device, for the Today filter. */
function endOfToday(): string {
  const d = new Date();
  d.setHours(24, 0, 0, 0);
  return d.toISOString();
}

// ---- inside an event ---------------------------------------------------------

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
  /** The event's invite code, XXXX-XXXX (made on first use): whoever types it can request to join. */
  inviteCode: async (id: string) => (await apiClient.get<{ code: string }>(`${E(id)}/invite-code`)).data,
  /** A new invite code; the old one stops working. */
  newInviteCode: async (id: string) => (await apiClient.post<{ code: string }>(`${E(id)}/invite-code`)).data,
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
