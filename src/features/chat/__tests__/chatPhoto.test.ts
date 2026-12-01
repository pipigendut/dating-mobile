import * as ImagePicker from 'expo-image-picker';
import { uploadMedia } from '../../../services/mediaUpload';
import { localFileInfo } from '../../../services/localFile';
import { compressImage } from '../../../shared/utils/imageCompressor';
import { isGif, pickChatPhoto, uploadChatPhoto } from '../chatPhoto';

jest.mock('expo-image-picker', () => ({
  launchImageLibraryAsync: jest.fn(),
  UIImagePickerPreferredAssetRepresentationMode: { Current: 'current' },
}));
jest.mock('../../../services/mediaUpload', () => ({ uploadMedia: jest.fn(async () => 'media-1') }));
jest.mock('../../../services/localFile', () => ({ localFileInfo: jest.fn() }));
jest.mock('../../../shared/utils/imageCompressor', () => ({ compressImage: jest.fn() }));

const asset = (over: Partial<ImagePicker.ImagePickerAsset>) => ({ uri: 'file:///a.jpg', width: 4000, height: 3000, ...over }) as ImagePicker.ImagePickerAsset;

describe('chat photos', () => {
  beforeEach(() => jest.clearAllMocks());

  it('tells a GIF by its type, or else its name', () => {
    expect(isGif({ uri: 'blob:x', mimeType: 'image/gif' })).toBe(true);
    expect(isGif({ uri: 'file:///party.GIF' })).toBe(true);
    expect(isGif({ uri: 'file:///a.gif', mimeType: 'image/jpeg' })).toBe(false);
    expect(isGif({ uri: 'file:///a.jpg' })).toBe(false);
  });

  it('picks photos only, as the file is', async () => {
    (ImagePicker.launchImageLibraryAsync as jest.Mock).mockResolvedValue({ canceled: true });
    expect(await pickChatPhoto()).toBeNull();
    expect(ImagePicker.launchImageLibraryAsync).toHaveBeenCalledWith(
      expect.objectContaining({ mediaTypes: ['images'], preferredAssetRepresentationMode: 'current' }),
    );
  });

  it('sends a GIF as it is, so it still moves', async () => {
    (localFileInfo as jest.Mock).mockResolvedValue({ size: 2 * 1024 * 1024 });
    await uploadChatPhoto(asset({ uri: 'file:///party.gif', mimeType: 'image/gif', width: 320, height: 240 }));
    expect(compressImage).not.toHaveBeenCalled();
    expect(uploadMedia).toHaveBeenCalledWith('file:///party.gif', expect.objectContaining({ mimeType: 'image/gif', meta: { width: 320, height: 240 } }));
  });

  it('refuses a GIF over 10 MB', async () => {
    (localFileInfo as jest.Mock).mockResolvedValue({ size: 11 * 1024 * 1024 });
    await expect(uploadChatPhoto(asset({ mimeType: 'image/gif' }))).rejects.toThrow(/too big/);
    expect(uploadMedia).not.toHaveBeenCalled();
  });

  it('makes any other photo smaller first, and sends its new size', async () => {
    (compressImage as jest.Mock).mockResolvedValue({ uri: 'file:///small.jpg', width: 1600, height: 1200, size: 300000 });
    await uploadChatPhoto(asset({ mimeType: 'image/heic' }));
    expect(uploadMedia).toHaveBeenCalledWith('file:///small.jpg', expect.objectContaining({ mimeType: 'image/jpeg', meta: { width: 1600, height: 1200 } }));
  });
});
