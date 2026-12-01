/** Hooks for the Events screen and its See all pages, joining and invitations, and their helpers. */
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { nextPageOf } from '../page';
import { eventApi } from './api';
import { eventKeys } from './keys';
import { EventListFilter, EventSection } from './types';

/** The Events screen: the first few of each section. Refreshed when the app comes back. */
export const useEventsOverview = (enabled = true) =>
  useQuery({ queryKey: eventKeys.overview, queryFn: eventApi.overview, enabled, staleTime: 60_000 });

/** One section of Events, page by page (fetchNextPage loads more). */
export function useEventList(section: EventSection, filter: EventListFilter) {
  const query = useInfiniteQuery({
    queryKey: eventKeys.list(section, filter),
    queryFn: ({ pageParam }) => eventApi.list(section, filter, pageParam),
    initialPageParam: 1,
    getNextPageParam: nextPageOf,
  });
  const items = query.data?.pages.flatMap((p) => p.items) ?? [];
  const total = query.data?.pages[0]?.total ?? 0;
  return { ...query, items, total };
}

export const useEventCities = () => useQuery({ queryKey: eventKeys.cities, queryFn: eventApi.cities, staleTime: 5 * 60_000 });

export const useInviteCodePreview = (code: string) =>
  useQuery({ queryKey: eventKeys.code(code), queryFn: () => eventApi.previewCode(code), retry: false });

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
export const useRequestByInviteCode = () => useRequestMutation(eventApi.requestByCode);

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
    // The invitation leaves the Events screen and its See all page.
    onSuccess: () => queryClient.invalidateQueries({ predicate: (q) => q.queryKey[0] === 'events' && (q.queryKey[1] === 'overview' || q.queryKey[1] === 'list') }),
  });
};

/** A message the server gave, or a fallback. */
export function apiMessage(err: any, fallback: string): string {
  return err?.response?.data?.message || fallback;
}
