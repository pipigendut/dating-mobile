import type { LocalFileInfo } from './localFile';

// In the browser, picked and edited files are blob: or data: URLs.
export const isLocalFile = (uri: string): boolean => uri.startsWith('blob:') || uri.startsWith('data:');

const blobOf = async (uri: string): Promise<Blob> => (await fetch(uri)).blob();

export async function localFileInfo(uri: string): Promise<LocalFileInfo> {
  const blob = await blobOf(uri);
  return { size: blob.size, mimeType: blob.type || undefined };
}

export async function sendLocalFile(
  url: string,
  uri: string,
  method: 'PUT' | 'POST',
  headers: Record<string, string>,
): Promise<number> {
  const response = await fetch(url, { method, headers, body: await blobOf(uri) });
  return response.status;
}
