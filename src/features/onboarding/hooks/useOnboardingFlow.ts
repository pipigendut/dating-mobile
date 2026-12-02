/** Onboarding step navigation, the hardware back button, and the final registration submit. */
import React, { useState } from 'react';
import { BackHandler } from 'react-native';
import { useUserStore } from '../../../store/useUserStore';
import { mapUserResponseToData } from '../../../utils/userMapper';
import { authErrorCode, authService, RegistrationProfile, signInMethodsRefusal } from '../../../services/api/auth';
import { signInHint } from '../../auth/signInMethods';
import { uploadMedia, isLocalFile } from '../../../services/mediaUpload';
import { useToastStore } from '../../../store/useToastStore';
import { useMasterStore } from '../../../store/useMasterStore';
import { asksOnLaunch, FCMService } from '../../../services/notifications/FCMService';
import { UserData } from '../../../shared/types/user';
import { showAlert } from '../../../shared/alert/showAlert';
import { apiMessage } from '../../../lib/apiError';

/** stepCount: the steps after identity, the last of which submits the registration. */
export function useOnboardingFlow(stepCount: number) {
  const { userData, setUserData, setUserStatus, setIsLoggedIn, setIsRegistering, setTokens, resetUser } = useUserStore();
  const { showToast } = useToastStore();
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [forceShowIdentity, setForceShowIdentity] = useState(false);
  const [loading, setLoading] = useState(false);
  const { fetchMasterData, isLoaded } = useMasterStore();

  React.useEffect(() => {
    fetchMasterData();
  }, []);


  // If user info is missing, show Identity Form first (not counted in percentage)
  const needsIdentity = !userData.fullName || !userData.dateOfBirth;

  const handleNext = async (stepData: Partial<UserData>) => {
    const { genders } = useMasterStore.getState();
    const updatedData = { ...userData, ...stepData };

    // Onboarding doesn't ask who they're interested in: it's the other gender,
    // and Edit profile can change it.
    if (stepData.gender) {
      const selectedGenderName = stepData.gender.name.toLowerCase();
      let interestedInGender: any = null;

      if (selectedGenderName === 'man' || selectedGenderName === 'men') {
        interestedInGender = genders.find(g => g.name.toLowerCase() === 'woman' || g.name.toLowerCase() === 'women');
      } else if (selectedGenderName === 'woman' || selectedGenderName === 'women') {
        interestedInGender = genders.find(g => g.name.toLowerCase() === 'man' || g.name.toLowerCase() === 'men');
      }

      if (interestedInGender) {
        updatedData.interestedGenders = [interestedInGender];
      }
    }

    setUserData(updatedData);

    const isStillMissingIdentity = !updatedData.fullName || !updatedData.dateOfBirth;

    if (needsIdentity || forceShowIdentity) {
      console.log('[Onboarding] Identity submitted. Proceeding to step 0. Missing?', isStillMissingIdentity);
      if (isStillMissingIdentity) return;
      setForceShowIdentity(false);
      // Let it re-render, it will naturally show step 0 since needsIdentity will become false
      return;
    }

    if (currentStepIndex < stepCount - 1) {
      console.log(`[Onboarding] Moving to step ${currentStepIndex + 1}`);
      setCurrentStepIndex(currentStepIndex + 1);
      return;
    }

    // Final step - submit everything
    console.log('[Onboarding] Final step reached. Current userData:', updatedData);
    try {
      setLoading(true);
      let token = '';
      // The phones get it; on the web it is a cookie.
      let refreshToken: string | undefined;

      const finalLanguages = updatedData.languages?.map(l => l.id);

      // Upload photos first. The user does not exist yet, so the uploads are
      // anonymous and get claimed by the account when registration succeeds.
      console.log('[Onboarding] Starting photo uploads...');
      let formattedPhotos: { media_id: string; is_main: boolean }[] = [];

      for (const p of (updatedData.photos || [])) {
        // Only files on the device can be uploaded. Without one, a Google
        // sign-up gets the Google account's photo from the server.
        if (!isLocalFile(p.url)) {
          continue;
        }

        try {
          const mediaId = await uploadMedia(p.url, { purpose: 'profile_photo', anonymous: true });
          formattedPhotos.push({ media_id: mediaId, is_main: p.isMain });
        } catch (uploadErr) {
          console.error('[Onboarding] Photo upload error:', uploadErr);
          throw new Error('Gagal mengunggah foto profil Anda. Coba lagi.');
        }
      }
      console.log('[Onboarding] Photo uploads complete.', formattedPhotos);

      if (!updatedData.fullName || !updatedData.dateOfBirth) {
        showToast('Missing required registration data', 'error');
        return;
      }
      const profile: RegistrationProfile = {
        full_name: updatedData.fullName,
        date_of_birth: updatedData.dateOfBirth,
        gender: updatedData.gender?.id,
        height_cm: updatedData.heightCm,
        bio: updatedData.bio,
        interested_in: updatedData.interestedGenders?.map(g => g.id).join(','),
        looking_for: updatedData.relationshipType?.id,
        location_city: updatedData.locationCity,
        location_country: updatedData.locationCountry,
        latitude: updatedData.latitude,
        longitude: updatedData.longitude,
        interests: updatedData.interests?.map(i => i.id),
        languages: finalLanguages,
        photos: formattedPhotos,
        show_in_swipe: updatedData.showInSwipe,
      };

      let response;
      if (updatedData.authMethod === 'email') {
        if (!updatedData.email || !updatedData.password || !updatedData.emailToken) {
          showToast('Verify your email to finish signing up', 'error');
          return;
        }
        response = await authService.register({
          ...profile, email: updatedData.email, password: updatedData.password, email_token: updatedData.emailToken,
        });
      } else if (updatedData.authMethod === 'google' || updatedData.authMethod === 'apple') {
        if (!updatedData.signupToken) {
          showToast('Sign in again to finish signing up', 'error');
          return;
        }
        response = await authService.providerRegister(updatedData.authMethod, updatedData.signupToken, profile);
      } else {
        console.warn('[Onboarding] Unknown auth method:', updatedData.authMethod);
        return;
      }
      token = response.token;
      refreshToken = response.refresh_token;
      if (response.user) {
        setUserData({ ...mapUserResponseToData(response.user), authMethod: updatedData.authMethod });
      }

      console.log('[Onboarding] Registration response token:', token ? 'Received' : 'Empty');

      if (token) {
        await setTokens(token, refreshToken);
        setIsLoggedIn(true);
        setUserStatus('active');
        setIsRegistering(false);

        // Prompt for notification permission and register device for FCM
        try {
          const hasPermission = asksOnLaunch && (await FCMService.requestPermission());
          if (hasPermission) {
            await FCMService.registerDevice();
          }
        } catch (fcmErr) {
          console.error('[Onboarding] FCM post-registration error:', fcmErr);
        }
      }

    } catch (error: any) {
      console.error('Registration failed:', error);
      const refusal = signInMethodsRefusal(error);
      if (refusal) {
        showToast(`This email already has an account. ${signInHint(refusal.methods)}`, 'error');
      } else if (authErrorCode(error) === 'email_not_verified') {
        showToast('Your email verification expired. Go back and verify your email again.', 'error');
      } else if (authErrorCode(error) === 'signup_expired') {
        showToast('Your sign-up expired. Sign in with Google again to finish.', 'error');
      } else if (authErrorCode(error) === 'underage' || authErrorCode(error) === 'invalid_date_of_birth') {
        // The server checks the birthday too: back to it, with the server's reason.
        showToast(error.response.data.message, 'error');
        setForceShowIdentity(true);
      } else {
        showToast(apiMessage(error, 'Failed to complete registration'), 'error');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    if (needsIdentity || forceShowIdentity) {
      showAlert(
        'Cancel Registration',
        'Are you sure you want to cancel and return to login?',
        [
          { text: 'Stay', style: 'cancel' },
          {
            text: 'Return to Login',
            style: 'destructive',
            onPress: async () => {
              try {
                const { signOutWithGoogle } = require('../../auth/services/googleAuth');
                await signOutWithGoogle();
              } catch { }
              await resetUser();
            }
          }
        ]
      );
    } else if (currentStepIndex === 0) {
      console.log('[Onboarding] handleBack: At step 0, forcing identity view');
      setForceShowIdentity(true);
    } else {
      setCurrentStepIndex(currentStepIndex - 1);
    }
    return true;
  };

  const progressPercent = needsIdentity ? 0 : Math.round(((currentStepIndex + 1) / stepCount) * 100);

  React.useEffect(() => {
    const backAction = () => {
      handleBack();
      return true; // We always handle back in onboarding to prevent exiting or weird navigation
    };

    const backHandler = BackHandler.addEventListener(
      'hardwareBackPress',
      backAction
    );

    return () => backHandler.remove();
  }, [currentStepIndex, forceShowIdentity, needsIdentity]); // Re-register if state that handles back logic changes

  return { userData, currentStepIndex, forceShowIdentity, needsIdentity, loading, isLoaded, progressPercent, handleNext, handleBack };
}
