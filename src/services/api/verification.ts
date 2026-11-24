import apiClient from '../../lib/api';

/** How a face verification request is decided: by the face matcher (auto) or by an admin (manual). */
export type VerificationMode = 'auto' | 'manual';
export type VerificationStatus = 'pending' | 'approved' | 'rejected';

export interface VerificationRequest {
  id: string;
  status: VerificationStatus;
  /** How this request was decided. */
  mode: VerificationMode;
  /** Why it was rejected, shown to the user. */
  review_note?: string;
  submitted_at: string;
  reviewed_at?: string;
}

export interface VerificationState {
  /** How new requests are decided right now. */
  mode: VerificationMode;
  /** The latest request, or null if the user never submitted one. */
  request: VerificationRequest | null;
}

export const verificationService = {
  /** The latest request and the current mode. */
  getLatest: async (): Promise<VerificationState> => {
    const response = await apiClient.get('/users/verifications/latest');
    return response.data;
  },

  /**
   * Submits a selfie uploaded with purpose "verification_selfie". In automatic
   * mode the answer is final; in manual mode it comes back pending.
   */
  submit: async (selfieMediaId: string): Promise<VerificationRequest> => {
    const response = await apiClient.post('/users/verifications', { media_id: selfieMediaId });
    return response.data;
  },
};
