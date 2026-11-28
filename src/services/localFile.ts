import * as FileSystem from 'expo-file-system/legacy';

export interface LocalFileInfo {
  size: number;
  /** Known where the platform keeps it with the file (the web's blobs). */
  mimeType?: string;
}

/** True for a file that still lives on the device and has to be uploaded. */
export const isLocalFile = (uri: string): boolean => uri.startsWith('file://') || uri.startsWith('content://');

/** The file's size; 0 when it is not there. */
export async function localFileInfo(uri: string): Promise<LocalFileInfo> {
  const info = await FileSystem.getInfoAsync(uri);
  return { size: info.exists ? info.size : 0 };
}

/** Sends the file's bytes as the request body; returns the HTTP status. */
export async function sendLocalFile(
  url: string,
  uri: string,
  method: 'PUT' | 'POST',
  headers: Record<string, string>,
): Promise<number> {
  const result = await FileSystem.uploadAsync(url, uri, {
    httpMethod: method,
    uploadType: FileSystem.FileSystemUploadType.BINARY_CONTENT,
    headers,
  });
  return result.status;
}
