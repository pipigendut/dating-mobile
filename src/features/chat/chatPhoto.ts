import * as ImagePicker from 'expo-image-picker';

import { uploadMedia } from '../../services/mediaUpload';
import { localFileInfo } from '../../services/localFile';
import { compressImage } from '../../shared/utils/imageCompressor';

/** The largest GIF sent as it is (the server's limit for a chat attachment). */
export const MAX_GIF_BYTES = 10 * 1024 * 1024;

/** Whether a picked photo is a GIF: kept as it is, so it still moves. */
export function isGif(asset: Pick<ImagePicker.ImagePickerAsset, 'mimeType' | 'uri' | 'fileName'>): boolean {
  if (asset.mimeType) return asset.mimeType.toLowerCase() === 'image/gif';
  const name = (asset.fileName ?? asset.uri).split('?')[0].toLowerCase();
  return name.endsWith('.gif');
}

/** Lets the user pick a photo from their library: photos only, no videos. Null when nothing was picked. */
export async function pickChatPhoto(): Promise<ImagePicker.ImagePickerAsset | null> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    quality: 1,
    // The file as it is (a GIF stays animated, not turned into a still).
    preferredAssetRepresentationMode: ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Current,
  });
  return result.canceled || !result.assets?.length ? null : result.assets[0];
}

/**
 * Uploads a picked photo for a chat: made smaller first (compressImage), or
 * a GIF as it is. Returns the media id to send.
 */
export async function uploadChatPhoto(asset: ImagePicker.ImagePickerAsset): Promise<string> {
  if (isGif(asset)) {
    const { size } = await localFileInfo(asset.uri);
    if (size > MAX_GIF_BYTES) throw new Error('This GIF is too big to send (10 MB at most).');
    return uploadMedia(asset.uri, {
      purpose: 'chat_attachment',
      mimeType: 'image/gif',
      meta: { width: asset.width || undefined, height: asset.height || undefined },
    });
  }
  const photo = await compressImage(asset.uri, asset);
  return uploadMedia(photo.uri, {
    purpose: 'chat_attachment',
    mimeType: 'image/jpeg',
    meta: { width: photo.width, height: photo.height },
  });
}
