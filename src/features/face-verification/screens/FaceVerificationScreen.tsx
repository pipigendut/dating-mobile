import React, { useState, useEffect, useRef } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ActivityIndicator, Image } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useTheme } from '../../../shared/hooks/useTheme';
import { X, Check, ShieldCheck, AlertTriangle, Camera as CameraIcon, Clock } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useUserStore } from '../../../store/useUserStore';
import * as ImageManipulator from 'expo-image-manipulator';
import { getImageSource } from '../../../shared/utils/image';
import { GlassView } from '../../../shared/components/ui/Glass';
import { font, glass, radius } from '../../../shared/theme/theme';
import { uploadMedia } from '../../../services/mediaUpload';
import { verificationService, VerificationMode } from '../../../services/api/verification';
import Svg, { Ellipse, Path } from 'react-native-svg';

type Status =
  | 'loading'
  | 'align'
  | 'countdown'
  | 'matching'
  | 'verified'
  | 'failed'
  | 'pending'
  | 'limit_exceeded'
  // The server could not check the selfie (e.g. the matcher is down).
  | 'unavailable';

export default function FaceVerificationScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);
  const { userData, setUserData } = useUserStore();

  const mainPhoto = userData.photos?.find((p: any) => p.isMain);

  const [status, setStatus] = useState<Status>('loading');
  const [countdown, setCountdown] = useState(3);
  const [isProcessing, setIsProcessing] = useState(false);
  const [matchProgress, setMatchProgress] = useState(0);
  // Whether the selfie is checked by the face matcher (auto) or reviewed by our team (manual).
  const [mode, setMode] = useState<VerificationMode>('auto');
  // The reason given when a request was rejected.
  const [rejectionNote, setRejectionNote] = useState<string>();

  // Where does the user stand? A request may be waiting for review, or a
  // review may have finished since the user last looked.
  useEffect(() => {
    let cancelled = false;
    verificationService
      .getLatest()
      .then(({ mode: currentMode, request }) => {
        if (cancelled) return;
        setMode(currentMode);
        if (request?.status === 'pending') {
          setStatus('pending');
        } else if (request?.status === 'approved' || userData.verifiedAt) {
          if (request?.reviewed_at) setUserData({ verifiedAt: request.reviewed_at });
          setStatus('verified');
        } else if (request?.status === 'rejected' && request.mode === 'manual') {
          // An admin's decision the user may not have seen yet.
          setRejectionNote(request.review_note);
          setStatus('failed');
        } else {
          setStatus('align');
        }
      })
      .catch(() => !cancelled && setStatus('align'));
    return () => {
      cancelled = true;
    };
    // Only on open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Handle countdown
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (status === 'countdown') {
      if (countdown > 0) {
        timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      } else {
        handleCompleteVerification();
      }
    }
    return () => clearTimeout(timer);
  }, [status, countdown]);

  const startCountdown = () => {
    setCountdown(3);
    setStatus('countdown');
  };

  const handleCompleteVerification = async () => {
    if (isProcessing) return;
    setStatus('matching');
    setIsProcessing(true);
    setMatchProgress(10);

    try {
      if (!cameraRef.current) throw new Error("Camera not ready");

      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.8,
        shutterSound: false,
      });

      setMatchProgress(30);

      const manipulated = await ImageManipulator.manipulateAsync(
        photo!.uri,
        [{ resize: { width: 400 } }],
        { compress: 0.6, format: ImageManipulator.SaveFormat.JPEG }
      );

      setMatchProgress(50);

      // The selfie goes through the media flow like any upload, as a private file.
      const mediaId = await uploadMedia(manipulated.uri, {
        purpose: 'verification_selfie',
        mimeType: 'image/jpeg',
        meta: { width: manipulated.width, height: manipulated.height },
      });

      setMatchProgress(80);

      const request = await verificationService.submit(mediaId);
      setMode(request.mode);
      setMatchProgress(100);

      if (request.status === 'approved') {
        setUserData({ verifiedAt: request.reviewed_at ?? new Date().toISOString() });
        setStatus('verified');
      } else if (request.status === 'pending') {
        setStatus('pending');
      } else {
        setRejectionNote(request.review_note);
        setStatus('failed');
      }
    } catch (error: any) {
      console.error('Verification API error:', error);
      
      if (error.response?.status === 429) {
        setStatus('limit_exceeded');
      } else if (error.response?.status === 503) {
        // Nothing was wrong with the selfie, and the attempt was not counted.
        setStatus('unavailable');
      } else if (error.response?.status === 409) {
        // Already waiting for review, or already verified.
        setStatus(userData.verifiedAt ? 'verified' : 'pending');
      } else {
        setRejectionNote(error.response?.data?.message);
        setStatus('failed');
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const retry = () => {
    setRejectionNote(undefined);
    setStatus('align');
    setMatchProgress(0);
  };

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

  const renderResult = ({ tone, icon, title, text, action, onPress }: {
    tone: string;
    icon: React.ReactNode;
    title: string;
    text?: string;
    action: string;
    onPress: () => void;
  }) => (
    <View style={styles.resultContainer}>
      <View style={styles.resultBody}>
        <View style={[styles.halo, { backgroundColor: tone + '24' }]}>
          <View style={[styles.haloCore, { backgroundColor: tone, shadowColor: tone }]}>{icon}</View>
        </View>
        <Text style={[styles.resultTitle, { color: colors.text }]} accessibilityRole="header">{title}</Text>
        {!!text && <Text style={[styles.resultSub, { color: colors.textSecondary }]}>{text}</Text>}
      </View>
      <TouchableOpacity
        style={[styles.pillButton, { backgroundColor: colors.primary, shadowColor: colors.primary }]}
        onPress={onPress}
        accessibilityRole="button"
      >
        <Text style={[styles.pillButtonText, { color: colors.white }]}>{action}</Text>
      </TouchableOpacity>
    </View>
  );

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
        renderResult({
          tone: colors.crush,
          icon: <Clock size={44} color={colors.white} strokeWidth={2.6} />,
          title: 'Selfie Received',
          text: 'Our team is reviewing your selfie. You will get the verified badge as soon as it is approved, usually within a day.',
          action: 'Return to Profile',
          onPress: () => navigation.goBack(),
        })
      ) : status === 'verified' ? (
        renderResult({
          tone: colors.online,
          icon: <Check size={44} color={colors.white} strokeWidth={3} />,
          title: 'Verification Successful!',
          action: 'Return to Profile',
          onPress: () => navigation.goBack(),
        })
      ) : status === 'failed' ? (
        renderResult({
          tone: colors.primary,
          icon: <X size={44} color={colors.white} strokeWidth={3} />,
          title: 'Verification Failed',
          text: rejectionNote || 'The face captured does not match your profile photo. Please try again in better lighting.',
          action: 'Try Again',
          onPress: retry,
        })
      ) : status === 'unavailable' ? (
        renderResult({
          tone: colors.amber,
          icon: <AlertTriangle size={42} color={amberIcon} strokeWidth={2.6} />,
          title: 'Verification Unavailable',
          text: 'We couldn’t check your selfie right now. This attempt didn’t count toward your daily limit. Please try again in a few minutes.',
          action: 'Try Again',
          onPress: retry,
        })
      ) : status === 'limit_exceeded' ? (
        renderResult({
          tone: colors.amber,
          icon: <AlertTriangle size={42} color={amberIcon} strokeWidth={2.6} />,
          title: 'Daily Limit Reached',
          text: 'You have exceeded the maximum number of face verification attempts allowed for today. Please come back and try again tomorrow.',
          action: 'Understood',
          onPress: () => navigation.goBack(),
        })
      ) : (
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
                onPress={startCountdown}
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
      )}
    </View>
  );
}

/** The guide sits on the camera feed, so it is white in both themes. */
const GUIDE_IDLE = 'rgba(255, 255, 255, 0.55)';
const GUIDE_WIDTH = 224;
const GUIDE_HEIGHT = 300;

/**
 * An oval to put the face in, with the feed around it dimmed. Dashed while
 * the user lines up, solid in the brand color while counting down.
 */
function FaceGuide({ counting, color }: { counting: boolean; color: string }) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const { width, height } = size;
  const cx = width / 2;
  const cy = height / 2;
  const rx = GUIDE_WIDTH / 2;
  const ry = GUIDE_HEIGHT / 2;
  // The frame with an oval hole in it (even-odd fill).
  const mask = `M0 0H${width}V${height}H0Z M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0Z`;

  return (
    <View
      style={StyleSheet.absoluteFill}
      pointerEvents="none"
      onLayout={(e) => setSize({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}
    >
      {width > 0 && (
        <Svg width={width} height={height}>
          <Path d={mask} fill="rgba(0, 0, 0, 0.45)" fillRule="evenodd" />
          <Ellipse
            cx={cx}
            cy={cy}
            rx={rx}
            ry={ry}
            fill="none"
            stroke={counting ? color : GUIDE_IDLE}
            strokeWidth={3.5}
            strokeDasharray={counting ? undefined : [10, 8]}
          />
        </Svg>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { justifyContent: 'center', alignItems: 'center', paddingHorizontal: 24 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingTop: 14,
    paddingBottom: 12,
    paddingHorizontal: 12,
  },
  roundButton: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerSpacer: { width: 44 },
  titleContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  title: { ...font('extrabold', 17) },
  cameraContainer: { flex: 1, paddingHorizontal: 16, paddingTop: 8 },
  cameraFrame: {
    flex: 1,
    borderRadius: radius.card,
    borderWidth: 1,
    overflow: 'hidden',
  },
  camera: { flex: 1 },
  referenceContainer: {
    position: 'absolute',
    top: 12,
    right: 12,
    alignItems: 'center',
    gap: 6,
    padding: 8,
    borderRadius: 18,
  },
  referenceLabel: { ...font('bold', 11), color: glass.content },
  referenceImage: { width: 58, height: 72, borderRadius: 12 },
  infoBox: { paddingTop: 16, paddingHorizontal: 20, paddingBottom: 30, alignItems: 'stretch', minHeight: 140, gap: 20 },
  instruction: { ...font('extrabold', 20, 26), textAlign: 'center' },
  pillButton: {
    height: 54,
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 20,
    alignSelf: 'stretch',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 20,
    elevation: 6,
  },
  pillButtonText: { ...font('extrabold', 15) },
  permissionText: { ...font('bold', 17), textAlign: 'center', marginTop: 20 },
  permissionButton: { marginTop: 24 },
  resultContainer: { flex: 1, paddingHorizontal: 20, paddingBottom: 30 },
  resultBody: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 20, paddingHorizontal: 4 },
  halo: {
    width: 128,
    height: 128,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  haloCore: {
    width: 84,
    height: 84,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.4,
    shadowRadius: 28,
    elevation: 8,
  },
  resultTitle: { ...font('extrabold', 28, 34), letterSpacing: -0.5, textAlign: 'center' },
  resultSub: { ...font('regular', 15, 22), textAlign: 'center', marginTop: -8 },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  loadingCard: {
    alignSelf: 'stretch',
    alignItems: 'center',
    gap: 16,
    padding: 24,
    borderRadius: radius.section,
    borderWidth: 1,
  },
  loadingText: { ...font('bold', 15, 22), textAlign: 'center' },
  progressTrack: { alignSelf: 'stretch', height: 6, borderRadius: radius.pill, overflow: 'hidden' },
  progressFill: { height: 6, borderRadius: radius.pill },
});
