import React from 'react';
import { Text, View, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useCameraPermissions } from 'expo-camera';
import { useTheme } from '../../../shared/hooks/useTheme';
import { X, Check, ShieldCheck, AlertTriangle, Camera as CameraIcon, Clock } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useFaceVerification } from '../hooks/useFaceVerification';
import { VerificationResult } from '../components/VerificationResult';
import { VerificationCamera } from '../components/VerificationCamera';
import { styles } from './FaceVerificationScreen.styles';

export default function FaceVerificationScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const [permission, requestPermission] = useCameraPermissions();
  const { cameraRef, mainPhoto, status, countdown, matchProgress, mode, rejectionNote, startCountdown, retry } = useFaceVerification();

  const containerStyle = [
    styles.container,
    { backgroundColor: colors.background, paddingTop: insets.top, paddingBottom: insets.bottom },
  ];

  if (!permission || !permission.granted) {
    return (
      <View style={[containerStyle, styles.centered]}>
        <View style={[styles.halo, { backgroundColor: colors.primarySoft }]}>
          <View style={[styles.haloCore, { backgroundColor: colors.primary, shadowColor: colors.primary }]}>
            <CameraIcon size={40} color={colors.white} strokeWidth={2.2} />
          </View>
        </View>
        <Text style={[styles.permissionText, { color: colors.text }]}>Camera permission is required</Text>
        <TouchableOpacity
          onPress={requestPermission}
          style={[styles.pillButton, styles.permissionButton, { backgroundColor: colors.primary, shadowColor: colors.primary }]}
          accessibilityRole="button"
        >
          <Text style={[styles.pillButtonText, { color: colors.white }]}>Grant Permission</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // White reads poorly on the bright amber of the dark theme; the background color reads on both.
  const amberIcon = colors.background;

  return (
    <View style={containerStyle}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={[styles.roundButton, { backgroundColor: colors.surface }]}
          accessibilityRole="button"
          accessibilityLabel="Close"
        >
          <X size={22} color={colors.text} strokeWidth={2.6} />
        </TouchableOpacity>
        <View style={styles.titleContainer}>
          <ShieldCheck size={18} color={colors.crush} strokeWidth={2.2} />
          <Text style={[styles.title, { color: colors.text }]} accessibilityRole="header">Identity Verification</Text>
        </View>
        <View style={styles.headerSpacer} />
      </View>

      {status === 'loading' ? (
        <View style={[styles.resultContainer, styles.centered]}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : status === 'pending' ? (
        <VerificationResult
          tone={colors.crush}
          icon={<Clock size={44} color={colors.white} strokeWidth={2.6} />}
          title="Selfie Received"
          text="Our team is reviewing your selfie. You will get the verified badge as soon as it is approved, usually within a day."
          action="Return to Profile"
          onPress={() => navigation.goBack()}
        />
      ) : status === 'verified' ? (
        <VerificationResult
          tone={colors.online}
          icon={<Check size={44} color={colors.white} strokeWidth={3} />}
          title="Verification Successful!"
          action="Return to Profile"
          onPress={() => navigation.goBack()}
        />
      ) : status === 'failed' ? (
        <VerificationResult
          tone={colors.primary}
          icon={<X size={44} color={colors.white} strokeWidth={3} />}
          title="Verification Failed"
          text={rejectionNote || 'The face captured does not match your profile photo. Please try again in better lighting.'}
          action="Try Again"
          onPress={retry}
        />
      ) : status === 'unavailable' ? (
        <VerificationResult
          tone={colors.amber}
          icon={<AlertTriangle size={42} color={amberIcon} strokeWidth={2.6} />}
          title="Verification Unavailable"
          text="We couldn’t check your selfie right now. This attempt didn’t count toward your daily limit. Please try again in a few minutes."
          action="Try Again"
          onPress={retry}
        />
      ) : status === 'limit_exceeded' ? (
        <VerificationResult
          tone={colors.amber}
          icon={<AlertTriangle size={42} color={amberIcon} strokeWidth={2.6} />}
          title="Daily Limit Reached"
          text="You have exceeded the maximum number of face verification attempts allowed for today. Please come back and try again tomorrow."
          action="Understood"
          onPress={() => navigation.goBack()}
        />
      ) : (
        <VerificationCamera
          cameraRef={cameraRef}
          mainPhoto={mainPhoto}
          status={status}
          countdown={countdown}
          mode={mode}
          matchProgress={matchProgress}
          onReady={startCountdown}
        />
      )}
    </View>
  );
}
