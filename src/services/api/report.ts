import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import apiClient from '../../lib/api';
import { useRefreshAfterBlockChange } from './block';

export type ReportReason =
  | 'fake_profile'
  | 'inappropriate_content'
  | 'harassment'
  | 'scam'
  | 'underage'
  | 'other';

/** The reasons, in the order the report sheet shows them. */
export const REPORT_REASONS: { value: ReportReason; label: string; hint: string }[] = [
  { value: 'fake_profile', label: 'Fake profile', hint: 'Photos of someone else, or not a real person' },
  { value: 'inappropriate_content', label: 'Inappropriate photos or content', hint: 'Nudity, violence or offensive content' },
  { value: 'harassment', label: 'Harassment or threats', hint: 'Abusive, threatening or unwanted messages' },
  { value: 'scam', label: 'Scam or spam', hint: 'Asking for money, selling, or links to other sites' },
  { value: 'underage', label: 'Under 18', hint: 'This person seems to be a minor' },
  { value: 'other', label: 'Something else', hint: 'Tell us what happened' },
];

/** Most details the server accepts, in characters. */
export const MAX_REPORT_DETAILS = 1000;

export interface ReportRequest {
  entity_id: string;
  reason: ReportReason;
  details?: string;
  /** Set when reporting from a chat: the last messages go with the report. */
  conversation_id?: string;
  also_block: boolean;
  /** Set when reporting from inside an event. */
  event_id?: string;
}

/** Someone from a chat that ended (an unmatch, or they deleted their account). */
export interface EndedChat {
  entity_id: string;
  type: 'user' | 'group';
  name: string;
  photo_url?: string;
  account_deleted: boolean;
  ended_at: string;
  /** You already reported them since the chat ended. */
  reported: boolean;
}

export const reportKeys = {
  recentChats: ['reports', 'recent-chats'] as const,
};

export const reportApi = {
  report: (body: ReportRequest) => apiClient.post('/reports', body),
  recentChats: async () => {
    const response = await apiClient.get<EndedChat[]>('/reports/recent-chats');
    return response.data;
  },
};

/**
 * The server's answer when the user's report on them is still open: nothing
 * new is filed, but a block asked for is applied.
 */
export function isAlreadyReported(err: unknown): boolean {
  const res = (err as { response?: { status?: number; data?: { errors?: { code?: string } } } })?.response;
  return res?.status === 409 && res.data?.errors?.code === 'already_reported';
}

/** Chats that ended in the last 30 days: they can still be reported. */
export const useRecentEndedChats = (enabled = true) =>
  useQuery({ queryKey: reportKeys.recentChats, queryFn: reportApi.recentChats, enabled });

export const useReport = () => {
  const queryClient = useQueryClient();
  const refreshAfterBlock = useRefreshAfterBlockChange();
  return useMutation({
    mutationFn: reportApi.report,
    onSuccess: (_data, body) => {
      queryClient.invalidateQueries({ queryKey: reportKeys.recentChats });
      if (body.also_block) refreshAfterBlock();
    },
    onError: (err, body) => {
      // Already reported: the block asked for was still applied.
      if (isAlreadyReported(err) && body.also_block) refreshAfterBlock();
    },
  });
};
