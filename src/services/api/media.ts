import apiClient from '../../lib/api';

/** What a media file is uploaded for. The backend applies a policy per purpose. */
export type MediaPurpose = 'profile_photo' | 'chat_attachment' | 'verification_selfie';

export interface CreateMediaUploadRequest {
  purpose: MediaPurpose;
  mime_type: string;
  size_bytes: number;
}

/** How to send the file straight to storage. */
export interface MediaUploadTicket {
  media_id: string;
  upload_url: string;
  method: string;
  /** Must be sent unchanged: they are part of the upload URL's signature. */
  headers: Record<string, string>;
  expires_at: string;
}

export interface MediaMeta {
  width?: number;
  height?: number;
  duration_ms?: number;
}

export interface MediaResponse {
  id: string;
  kind: 'image' | 'gif' | 'video' | 'audio' | 'file';
  mime_type: string;
  size_bytes: number;
  url: string;
  width?: number;
  height?: number;
  duration_ms?: number;
}

/**
 * `anonymous` selects the endpoints usable before the user is registered
 * (onboarding photos). Everything else uses the authenticated ones.
 */
const base = (anonymous: boolean) => (anonymous ? '/media/public-uploads' : '/media/uploads');

export const mediaApi = {
  createUpload: async (body: CreateMediaUploadRequest, anonymous = false): Promise<MediaUploadTicket> => {
    const response = await apiClient.post(base(anonymous), body);
    return response.data;
  },

  completeUpload: async (mediaId: string, meta: MediaMeta = {}, anonymous = false): Promise<MediaResponse> => {
    const response = await apiClient.post(`${base(anonymous)}/${mediaId}/complete`, meta);
    return response.data;
  },
};
