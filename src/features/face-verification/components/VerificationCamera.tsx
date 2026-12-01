/** The live selfie step: the front camera with the face guide, the instruction, and the progress while matching. */
import React from 'react';
import { Text, View, TouchableOpacity, ActivityIndicator, Image } from 'react-native';
import { CameraView } from 'expo-camera';
import { Camera as CameraIcon } from 'lucide-react-native';
import { useTheme } from '../../../shared/hooks/useTheme';
import { getImageSource } from '../../../shared/utils/image';
import { GlassView } from '../../../shared/components/ui/Glass';
import { VerificationMode } from '../../../services/api/verification';
import { FaceGuide } from './FaceGuide';
import { styles } from '../screens/FaceVerificationScreen.styles';
import type { Status, useFaceVerification } from '../hooks/useFaceVerification';

interface VerificationCameraProps {
  cameraRef: React.RefObject<CameraView | null>;
  mainPhoto: ReturnType<typeof useFaceVerification>['mainPhoto'];
  status: Status;
  countdown: number;
  mode: VerificationMode;
  matchProgress: number;
  onReady: () => void;
}

export function VerificationCamera({ cameraRef, mainPhoto, status, countdown, mode, matchProgress, onReady }: VerificationCameraProps) {
  const { colors } = useTheme();

  return (
    <>
      <View style={styles.cameraContainer}>
        <View
          style={[styles.cameraFrame, { backgroundColor: colors.surface, borderColor: colors.border }]}
          accessibilityRole="image"
          accessibilityLabel="Front camera preview"
        >
          <CameraView
            // @ts-ignore
            ref={cameraRef}
            style={styles.camera}
            facing="front"
            mode="picture"
            flash="off"
            animateShutter={false}
          >
            <FaceGuide counting={status === 'countdown'} color={colors.primary} />

            {mainPhoto && (
              <GlassView style={styles.referenceContainer}>
                <Text style={styles.referenceLabel}>Matching with:</Text>
                <Image
                  source={getImageSource(mainPhoto.url)}
                  style={styles.referenceImage}
                  accessibilityLabel="Your main photo"
                />
              </GlassView>
            )}
          </CameraView>
        </View>
      </View>

      <View style={styles.infoBox}>
        <Text style={[styles.instruction, { color: colors.text }]} accessibilityLiveRegion="polite">
          {status === 'align' && "Align your face in the frame"}
          {status === 'countdown' && `Hold still... ${countdown}`}
          {status === 'matching' && (mode === 'manual' ? `Sending: ${matchProgress}%` : `Analyzing Match: ${matchProgress}%`)}
        </Text>

        {status === 'align' && (
          <TouchableOpacity
            style={[styles.pillButton, { backgroundColor: colors.primary, shadowColor: colors.primary }]}
            onPress={onReady}
            accessibilityRole="button"
          >
            <CameraIcon color={colors.white} size={20} strokeWidth={2.2} />
            <Text style={[styles.pillButtonText, { color: colors.white }]}>I’m Ready</Text>
          </TouchableOpacity>
        )}
      </View>

      {status === 'matching' && (
        <View style={styles.loadingOverlay}>
          <View style={[styles.loadingCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={[styles.loadingText, { color: colors.text }]}>
              {mode === 'manual' ? 'Sending your selfie for review...' : 'Comparing biometric data...'}
            </Text>
            <View style={[styles.progressTrack, { backgroundColor: colors.surface2 }]}>
              <View style={[styles.progressFill, { width: `${matchProgress}%`, backgroundColor: colors.primary }]} />
            </View>
          </View>
        </View>
      )}
    </>
  );
}
