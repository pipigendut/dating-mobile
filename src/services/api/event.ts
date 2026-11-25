import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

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
