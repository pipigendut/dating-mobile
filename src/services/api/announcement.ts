import { useMutation, useQuery } from '@tanstack/react-query';

import apiClient from '../../lib/api';

export interface Announcement {
  id: string;
  title: string;
  body: string;
  image_url: string | null;
  /** Both CTA fields are set, or both null. */
  cta_label: string | null;
  cta_target: string | null;
}

export const announcementKeys = {
  due: ['announcements', 'due'] as const,
};

export const announcementService = {
  /** The announcements due for me now, highest priority first; the server applies audience, period and frequency. */
  getDue: async () => {
    const response = await apiClient.get('/announcements');
    return response.data as Announcement[];
  },
  markSeen: async (id: string) => {
    await apiClient.post(`/announcements/${id}/seen`);
  },
};

/**
 * Fetched once per app session: what is due depends on what was marked seen,
 * so refetching after showing would only return less (or nothing).
 */
export const useDueAnnouncements = (enabled: boolean) =>
  useQuery({
    queryKey: announcementKeys.due,
    queryFn: announcementService.getDue,
    enabled,
    staleTime: Infinity,
  });

export const useMarkAnnouncementSeen = () =>
  useMutation({ mutationFn: announcementService.markSeen });
