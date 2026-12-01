/** Hooks for inside an event: participants, profiles, comments, matches, chats, results and organizer tools. */
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { nextPageOf, Page } from '../page';
import { eventInsideApi } from './api';
import { eventKeys, insideKeys } from './keys';
import { JoinRequestFilter } from './types';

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
export const useInviteCode = (id: string, enabled: boolean) =>
  useQuery({ queryKey: insideKeys.inviteCode(id), queryFn: () => eventInsideApi.inviteCode(id), enabled });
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
