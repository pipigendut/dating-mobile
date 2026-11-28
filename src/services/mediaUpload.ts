import { mediaApi, MediaMeta, MediaPurpose } from './api/media';
import { localFileInfo, sendLocalFile } from './localFile';

export { isLocalFile } from './localFile';

const MIME_BY_EXTENSION: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
  mp4: 'video/mp4',
  mov: 'video/quicktime',
  webm: 'video/webm',
};

/** Guesses the MIME type from the file extension; pass `mimeType` to override. */
export const guessMimeType = (fileUri: string): string => {
  const extension = fileUri.split('?')[0].split('.').pop()?.toLowerCase() ?? '';
  return MIME_BY_EXTENSION[extension] ?? 'image/jpeg';
};

export interface UploadMediaOptions {
  purpose: MediaPurpose;
  mimeType?: string;
  /** Use before the user is registered (onboarding). */
  anonymous?: boolean;
  meta?: MediaMeta;
}

/**
 * Uploads a local file (a device file, or a blob/data URL on the web) through the backend's media flow and returns the media
 * id to attach to a feature (e.g. a profile photo):
 *
 *   1. ask the backend for an upload URL (it validates type and size),
 *   2. send the file straight to storage,
 *   3. confirm, so the backend verifies the file and marks it ready.
 */
export const uploadMedia = async (fileUri: string, options: UploadMediaOptions): Promise<string> => {
  const { purpose, anonymous = false, meta } = options;
  const info = await localFileInfo(fileUri);
  if (!info.size) {
    throw new Error('File to upload was not found');
  }
  const mimeType = options.mimeType ?? info.mimeType ?? guessMimeType(fileUri);

  // The size is part of the upload URL's signature, so it must be exact.
  const ticket = await mediaApi.createUpload(
    { purpose, mime_type: mimeType, size_bytes: info.size },
    anonymous,
  );

  const status = await sendLocalFile(ticket.upload_url, fileUri, ticket.method as 'PUT' | 'POST', ticket.headers);
  if (status < 200 || status >= 300) {
    throw new Error(`Upload to storage failed with status ${status}`);
  }

  await mediaApi.completeUpload(ticket.media_id, meta, anonymous);
  return ticket.media_id;
};
