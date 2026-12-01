/** The selfie verification flow: the user's standing, the countdown, and the capture, upload and check. */
import { useState, useEffect, useRef } from 'react';
import { CameraView } from 'expo-camera';
import * as ImageManipulator from 'expo-image-manipulator';
import { useUserStore } from '../../../store/useUserStore';
import { uploadMedia } from '../../../services/mediaUpload';
import { verificationService, VerificationMode } from '../../../services/api/verification';

export type Status =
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

export function useFaceVerification() {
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

  return { cameraRef, mainPhoto, status, countdown, matchProgress, mode, rejectionNote, startCountdown, retry };
}
