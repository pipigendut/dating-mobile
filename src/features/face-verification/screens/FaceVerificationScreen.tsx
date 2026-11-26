import React, { useState, useEffect, useRef } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ActivityIndicator, Image } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useTheme } from '../../../shared/hooks/useTheme';
import { X, CheckCircle2, ShieldCheck, AlertTriangle, Camera as CameraIcon, Clock } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import { useUserStore } from '../../../store/useUserStore';
import * as ImageManipulator from 'expo-image-manipulator';
import { getImageSource } from '../../../shared/utils/image';
import { uploadMedia } from '../../../services/mediaUpload';
import { verificationService, VerificationMode } from '../../../services/api/verification';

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

  if (!permission || !permission.granted) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={{ color: colors.text }}>Camera permission is required</Text>
        <TouchableOpacity onPress={requestPermission} style={{ marginTop: 20 }}>
          <Text style={{ color: colors.primary }}>Grant Permission</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.closeBtn}>
          <X size={24} color={colors.text} />
        </TouchableOpacity>
        <View style={styles.titleContainer}>
          <ShieldCheck size={20} color={colors.primary} />
          <Text style={[styles.title, { color: colors.text }]}>Identity Verification</Text>
        </View>
      </View>
      
      {status === 'loading' ? (
        <View style={styles.resultContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : status === 'pending' ? (
        <View style={styles.resultContainer}>
          <View style={[styles.successIconBg, { backgroundColor: 'rgba(59, 130, 246, 0.1)' }]}>
            <Clock size={80} color="#3b82f6" />
          </View>
          <Text style={[styles.resultTitle, { color: colors.text }]}>Selfie Received</Text>
          <Text style={[styles.resultSub, { color: colors.textSecondary }]}>
            Our team is reviewing your selfie. You will get the verified badge as soon as it is approved, usually within a day.
          </Text>
          <TouchableOpacity
            style={[styles.doneBtn, { backgroundColor: colors.primary }]}
            onPress={() => navigation.goBack()}
          >
            <Text style={styles.doneBtnText}>Return to Profile</Text>
          </TouchableOpacity>
        </View>
      ) : status === 'verified' ? (
        <View style={styles.resultContainer}>
          <View style={styles.successIconBg}>
            <CheckCircle2 size={80} color="#10b981" />
          </View>
          <Text style={[styles.resultTitle, { color: colors.text }]}>Verification Successful!</Text>
          <TouchableOpacity 
            style={[styles.doneBtn, { backgroundColor: colors.primary }]}
            onPress={() => navigation.goBack()}
          >
            <Text style={styles.doneBtnText}>Return to Profile</Text>
          </TouchableOpacity>
        </View>
      ) : status === 'failed' ? (
        <View style={styles.resultContainer}>
          <View style={[styles.successIconBg, { backgroundColor: 'rgba(239, 68, 68, 0.1)' }]}>
            <X size={80} color="#ef4444" />
          </View>
          <Text style={[styles.resultTitle, { color: colors.text }]}>Verification Failed</Text>
          <Text style={[styles.resultSub, { color: colors.textSecondary }]}>
            {rejectionNote || 'The face captured does not match your profile photo. Please try again in better lighting.'}
          </Text>
          <TouchableOpacity 
            style={[styles.doneBtn, { backgroundColor: colors.primary }]}
            onPress={() => {
              setRejectionNote(undefined);
              setStatus('align');
              setMatchProgress(0);
            }}
          >
            <Text style={styles.doneBtnText}>Try Again</Text>
          </TouchableOpacity>
        </View>
      ) : status === 'unavailable' ? (
        <View style={styles.resultContainer}>
          <View style={[styles.successIconBg, { backgroundColor: 'rgba(245, 158, 11, 0.1)' }]}>
            <AlertTriangle size={80} color="#f59e0b" />
          </View>
          <Text style={[styles.resultTitle, { color: colors.text }]}>Verification Unavailable</Text>
          <Text style={[styles.resultSub, { color: colors.textSecondary }]}>
            We couldn’t check your selfie right now. This attempt didn’t count toward your daily limit. Please try again in a few minutes.
          </Text>
          <TouchableOpacity
            style={[styles.doneBtn, { backgroundColor: colors.primary }]}
            onPress={() => {
              setStatus('align');
              setMatchProgress(0);
            }}
          >
            <Text style={styles.doneBtnText}>Try Again</Text>
          </TouchableOpacity>
        </View>
      ) : status === 'limit_exceeded' ? (
        <View style={styles.resultContainer}>
          <View style={[styles.successIconBg, { backgroundColor: 'rgba(245, 158, 11, 0.1)' }]}>
            <AlertTriangle size={80} color="#f59e0b" />
          </View>
          <Text style={[styles.resultTitle, { color: colors.text }]}>Daily Limit Reached</Text>
          <Text style={[styles.resultSub, { color: colors.textSecondary }]}>
            You have exceeded the maximum number of face verification attempts allowed for today. Please come back and try again tomorrow.
          </Text>
          <TouchableOpacity 
            style={[styles.doneBtn, { backgroundColor: colors.primary }]}
            onPress={() => navigation.goBack()}
          >
            <Text style={styles.doneBtnText}>Understood</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          <View style={styles.cameraContainer}>
            <View style={styles.cameraFrame}>
              <CameraView 
                // @ts-ignore
                ref={cameraRef}
                style={styles.camera} 
                facing="front"
                mode="picture"
                flash="off"
                animateShutter={false}
              >
                <View style={styles.overlay}>
                  <View style={[
                    styles.guide, 
                    { borderColor: status === 'countdown' ? colors.primary : 'rgba(255,255,255,0.5)' }
                  ]} />
                </View>
                
                {mainPhoto && (
                  <View style={styles.referenceContainer}>
                    <Text style={styles.referenceLabel}>Matching with:</Text>
                    <Image source={getImageSource(mainPhoto.url)} style={styles.referenceImage} />
                  </View>
                )}
              </CameraView>
            </View>
          </View>

          <View style={styles.infoBox}>
            <Text style={[styles.instruction, { color: colors.text }]}>
              {status === 'align' && "Align your face in the frame"}
              {status === 'countdown' && `Hold still... ${countdown}`}
              {status === 'matching' && (mode === 'manual' ? `Sending: ${matchProgress}%` : `Analyzing Match: ${matchProgress}%`)}
            </Text>
            
            {status === 'align' && (
              <TouchableOpacity 
                style={[styles.captureBtn, { backgroundColor: colors.primary }]}
                onPress={startCountdown}
              >
                <CameraIcon color="white" size={24} style={{ marginRight: 8 }} />
                <Text style={styles.captureBtnText}>I’m Ready</Text>
              </TouchableOpacity>
            )}
          </View>

          {status === 'matching' && (
            <View style={styles.loadingOverlay}>
              <ActivityIndicator size="large" color={colors.primary} />
              <Text style={[styles.loadingText, { color: 'white' }]}>
                {mode === 'manual' ? 'Sending your selfie for review...' : 'Comparing biometric data...'}
              </Text>
            </View>
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', padding: 20, paddingTop: 60 },
  titleContainer: { flexDirection: 'row', alignItems: 'center', marginLeft: 15 },
  closeBtn: { padding: 8 },
  title: { fontSize: 18, fontWeight: 'bold', marginLeft: 8 },
  cameraContainer: { flex: 1, paddingHorizontal: 20 },
  cameraFrame: { flex: 1, borderRadius: 40, overflow: 'hidden', backgroundColor: 'black', elevation: 10, shadowColor: '#000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.3, shadowRadius: 20 },
  camera: { flex: 1 },
  overlay: { ...StyleSheet.absoluteFillObject, justifyContent: 'center', alignItems: 'center' },
  guide: { width: 280, height: 380, borderWidth: 4, borderRadius: 140, borderStyle: 'dashed' },
  referenceContainer: { position: 'absolute', bottom: 20, right: 20, alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.6)', padding: 8, borderRadius: 15, borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)' },
  referenceLabel: { color: 'white', fontSize: 10, marginBottom: 5, fontWeight: '600' },
  referenceImage: { width: 60, height: 60, borderRadius: 10 },
  infoBox: { padding: 30, alignItems: 'center', minHeight: 180 },
  instruction: { fontSize: 20, fontWeight: 'bold', marginBottom: 20, textAlign: 'center' },
  captureBtn: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 40, paddingVertical: 15, borderRadius: 30 },
  captureBtnText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
  resultContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 30 },
  successIconBg: { width: 150, height: 150, borderRadius: 75, backgroundColor: 'rgba(16, 185, 129, 0.1)', justifyContent: 'center', alignItems: 'center', marginBottom: 30 },
  resultTitle: { fontSize: 24, fontWeight: 'bold', textAlign: 'center' },
  resultSub: { fontSize: 16, textAlign: 'center', marginTop: 15, marginBottom: 40, paddingHorizontal: 20 },
  doneBtn: { paddingHorizontal: 50, paddingVertical: 18, borderRadius: 30, width: '100%', alignItems: 'center' },
  doneBtnText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
  loadingOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: 20, fontSize: 16, fontWeight: '600' }
});
