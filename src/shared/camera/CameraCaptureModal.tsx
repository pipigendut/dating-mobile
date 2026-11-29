import React, { useRef, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { CameraView, useCameraPermissions, type CameraType } from 'expo-camera';
import * as ImageManipulator from 'expo-image-manipulator';
import { Camera as CameraIcon, RefreshCw, X } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { font, glass, radius } from '../theme/theme';
import { useTheme } from '../hooks/useTheme';

interface CameraCaptureModalProps {
  visible: boolean;
  /** The photo's width to height, e.g. [4, 5]; the shot is cropped to it. */
  aspect: [number, number];
  onCapture: (uri: string) => void;
  onClose: () => void;
}

/**
 * Takes a photo with the device's camera in the page. The web needs it: there
 * the image picker's camera is a file input, which a desktop browser opens as
 * a file picker.
 */
export function CameraCaptureModal({ visible, aspect, onCapture, onClose }: CameraCaptureModalProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const camera = useRef<CameraView>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [facing, setFacing] = useState<CameraType>('front');
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const close = () => {
    setReady(false);
    setError(null);
    onClose();
  };

  const shoot = async () => {
    if (!camera.current || busy) return;
    setBusy(true);
    setError(null);
    try {
      const photo = await camera.current.takePictureAsync({ quality: 1 });
      if (!photo) throw new Error('no photo');
      onCapture(await cropTo(photo.uri, photo.width, photo.height, aspect));
      setReady(false);
    } catch {
      setError("Couldn't take the photo. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const granted = permission?.granted;

  return (
    <Modal visible={visible} animationType="fade" onRequestClose={close}>
      <View style={[styles.screen, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 24 }]}>
        <View style={styles.topBar}>
          <Pressable onPress={close} style={styles.roundButton} accessibilityRole="button" accessibilityLabel="Close camera">
            <X size={22} color={glass.content} strokeWidth={2.4} />
          </Pressable>
          <Text style={styles.title} accessibilityRole="header">Take Photo</Text>
          <View style={styles.spacer} />
        </View>

        <View style={styles.stage}>
          {granted ? (
            <View style={[styles.frame, { aspectRatio: aspect[0] / aspect[1] }]}>
              {visible && (
                <CameraView
                  ref={camera}
                  style={StyleSheet.absoluteFill}
                  facing={facing}
                  mode="picture"
                  mirror={facing === 'front'}
                  onCameraReady={() => setReady(true)}
                  onMountError={() => setError('The camera could not start. Check that no other app is using it.')}
                />
              )}
              {!ready && !error && <ActivityIndicator style={StyleSheet.absoluteFill} color={glass.content} />}
            </View>
          ) : (
            <View style={styles.permission}>
              <CameraIcon size={40} color={glass.content} strokeWidth={2} />
              <Text style={styles.permissionText}>
                {permission && !permission.canAskAgain
                  ? 'Camera access is blocked. Allow it in your browser or device settings.'
                  : 'Allow camera access to take a photo.'}
              </Text>
              {(!permission || permission.canAskAgain) && (
                <Pressable
                  onPress={requestPermission}
                  style={[styles.permissionButton, { backgroundColor: colors.primary }]}
                  accessibilityRole="button"
                >
                  <Text style={styles.permissionButtonText}>Allow Camera</Text>
                </Pressable>
              )}
            </View>
          )}
          {error && <Text style={styles.error} accessibilityRole="alert">{error}</Text>}
        </View>

        {granted && (
          <View style={styles.controls}>
            <View style={styles.spacer} />
            <Pressable
              onPress={shoot}
              disabled={!ready || busy}
              style={[styles.shutter, (!ready || busy) && styles.disabled]}
              accessibilityRole="button"
              accessibilityLabel="Take photo"
              accessibilityState={{ disabled: !ready || busy, busy }}
            >
              {busy ? <ActivityIndicator color="#000" /> : <View style={styles.shutterInner} />}
            </Pressable>
            <Pressable
              onPress={() => {
                setReady(false);
                setFacing((f) => (f === 'front' ? 'back' : 'front'));
              }}
              style={styles.roundButton}
              accessibilityRole="button"
              accessibilityLabel="Switch camera"
            >
              <RefreshCw size={22} color={glass.content} strokeWidth={2.4} />
            </Pressable>
          </View>
        )}
      </View>
    </Modal>
  );
}

/** Crops the middle of a width x height photo to aspect. */
async function cropTo(uri: string, width: number, height: number, [aw, ah]: [number, number]): Promise<string> {
  const ratio = aw / ah;
  const crop =
    width / height > ratio
      ? { originX: Math.round((width - height * ratio) / 2), originY: 0, width: Math.round(height * ratio), height }
      : { originX: 0, originY: Math.round((height - width / ratio) / 2), width, height: Math.round(width / ratio) };
  const out = await ImageManipulator.manipulateAsync(uri, [{ crop }], { compress: 1, format: ImageManipulator.SaveFormat.JPEG });
  return out.uri;
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#000',
    paddingHorizontal: 20,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    ...font('extrabold', 17),
    color: glass.content,
  },
  roundButton: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
  },
  // Keeps the title and the shutter centred.
  spacer: {
    width: 44,
    height: 44,
  },
  stage: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
  },
  frame: {
    width: '100%',
    maxWidth: 480,
    maxHeight: '100%',
    borderRadius: radius.card,
    overflow: 'hidden',
    backgroundColor: '#111',
    justifyContent: 'center',
  },
  permission: {
    alignItems: 'center',
    gap: 16,
    paddingHorizontal: 24,
  },
  permissionText: {
    ...font('semibold', 15, 22),
    color: glass.contentSecondary,
    textAlign: 'center',
  },
  permissionButton: {
    height: 48,
    paddingHorizontal: 24,
    borderRadius: radius.pill,
    justifyContent: 'center',
  },
  permissionButtonText: {
    ...font('extrabold', 15),
    color: glass.content,
  },
  error: {
    ...font('semibold', 14),
    color: '#FCA5A5',
    textAlign: 'center',
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
  },
  shutter: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 4,
    borderColor: glass.content,
    justifyContent: 'center',
    alignItems: 'center',
  },
  shutterInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: glass.content,
  },
  disabled: {
    opacity: 0.5,
  },
});
