/** Adding a profile photo from the camera or the gallery, compressed before it joins the list. */
import type { Dispatch, SetStateAction } from 'react';
import * as ImagePicker from 'expo-image-picker';

import { UserPhoto } from '../../../shared/types/user';
import { useToastStore } from '../../../store/useToastStore';
import { useTakePhoto } from '../../../shared/camera/useTakePhoto';
import { compressImage } from '../../../shared/utils/imageCompressor';
import { showAlert } from '../../../shared/alert/showAlert';

interface UseProfilePhotoPickerOptions {
  setPhotos: Dispatch<SetStateAction<UserPhoto[]>>;
  setUploading: Dispatch<SetStateAction<boolean>>;
}

export function useProfilePhotoPicker({ setPhotos, setUploading }: UseProfilePhotoPickerOptions) {
  const { showToast } = useToastStore();

  const addPhoto = async (uri: string) => {
    setUploading(true);
    try {
      const { uri: compressedUri } = await compressImage(uri);
      setPhotos((current) => [...current, { url: compressedUri, isMain: current.length === 0 } satisfies UserPhoto]);
    } catch {
      showToast('Failed to process photo', 'error');
    } finally {
      setUploading(false);
    }
  };

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      showToast('We need access to your photos to continue.', 'error');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [3, 4],
      quality: 1,
    });
    if (!result.canceled && result.assets.length > 0) addPhoto(result.assets[0].uri);
  };

  const { takePhoto, camera } = useTakePhoto({
    aspect: [3, 4],
    onPhoto: addPhoto,
    onPermissionDenied: () => showToast('We need camera permission to take pictures.', 'error'),
  });

  const showPhotoOptions = () => {
    showAlert('Add Photo', 'Choose an option', [
      { text: 'Take Photo', onPress: takePhoto },
      { text: 'Choose from Gallery', onPress: pickImage },
      { text: 'Cancel', style: 'cancel' }
    ]);
  };

  return { showPhotoOptions, camera };
}
