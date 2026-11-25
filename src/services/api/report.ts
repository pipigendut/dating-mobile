import { useMutation } from '@tanstack/react-query';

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
}

export const reportApi = {
  report: (body: ReportRequest) => apiClient.post('/reports', body),
};

export const useReport = () => {
  const refreshAfterBlock = useRefreshAfterBlockChange();
  return useMutation({
    mutationFn: reportApi.report,
    onSuccess: (_data, body) => {
      if (body.also_block) refreshAfterBlock();
    },
  });
};
