import * as FileSystem from 'expo-file-system/legacy';
import { mediaApi, MediaMeta, MediaPurpose } from './api/media';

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

/** True for a file that still lives on the device and has to be uploaded. */
export const isLocalFile = (uri: string): boolean =>
  uri.startsWith('file://') || uri.startsWith('content://');

export interface UploadMediaOptions {
  purpose: MediaPurpose;
  mimeType?: string;
  /** Use before the user is registered (onboarding). */
  anonymous?: boolean;
  meta?: MediaMeta;
}

/**
 * Uploads a local file through the backend's media flow and returns the media
 * id to attach to a feature (e.g. a profile photo):
 *
 *   1. ask the backend for an upload URL (it validates type and size),
 *   2. send the file straight to storage,
 *   3. confirm, so the backend verifies the file and marks it ready.
 */
export const uploadMedia = async (fileUri: string, options: UploadMediaOptions): Promise<string> => {
  const { purpose, anonymous = false, meta } = options;
  const mimeType = options.mimeType ?? guessMimeType(fileUri);

  const info = await FileSystem.getInfoAsync(fileUri);
  if (!info.exists || !info.size) {
    throw new Error('File to upload was not found');
  }

  // The size is part of the upload URL's signature, so it must be exact.
  const ticket = await mediaApi.createUpload(
    { purpose, mime_type: mimeType, size_bytes: info.size },
    anonymous,
  );

  const upload = await FileSystem.uploadAsync(ticket.upload_url, fileUri, {
    httpMethod: ticket.method as 'PUT' | 'POST',
    uploadType: FileSystem.FileSystemUploadType.BINARY_CONTENT,
    headers: ticket.headers,
  });
  if (upload.status < 200 || upload.status >= 300) {
    throw new Error(`Upload to storage failed with status ${upload.status}`);
  }

  await mediaApi.completeUpload(ticket.media_id, meta, anonymous);
  return ticket.media_id;
};
