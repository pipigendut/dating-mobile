import React, { useState } from 'react';
import { Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';

import { CameraCaptureModal } from './CameraCaptureModal';

interface UseTakePhotoOptions {
  /** The photo's width to height, e.g. [4, 5]. */
  aspect: [number, number];
  onPhoto: (uri: string) => void;
  /** The phones refused the camera. */
  onPermissionDenied: () => void;
}

/**
 * "Take Photo": the system camera on the phones; on the web, the camera in a
 * modal (render `camera` once in the screen), since a browser's file input
 * would only pick a file on a computer.
 */
export function useTakePhoto({ aspect, onPhoto, onPermissionDenied }: UseTakePhotoOptions) {
  const [open, setOpen] = useState(false);

  const takePhoto = async () => {
    if (Platform.OS === 'web') {
      setOpen(true);
      return;
    }
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      onPermissionDenied();
      return;
    }
    const result = await ImagePicker.launchCameraAsync({ allowsEditing: true, aspect, quality: 1 });
    if (!result.canceled && result.assets.length > 0) onPhoto(result.assets[0].uri);
  };

  const camera =
    Platform.OS === 'web' ? (
      <CameraCaptureModal
        visible={open}
        aspect={aspect}
        onClose={() => setOpen(false)}
        onCapture={(uri) => {
          setOpen(false);
          onPhoto(uri);
        }}
      />
    ) : null;

  return { takePhoto, camera };
}
