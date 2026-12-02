/** Google and Apple sign-in: the native pickers, then signing in or starting the sign-up with the account picked. */
import { useEffect } from 'react';
import { useUserStore } from '../../../store/useUserStore';
import { mapUserResponseToData } from '../../../utils/userMapper';
import { initializeGoogleSignIn, signInWithGoogle, type GoogleAccount } from '../services/googleAuth';
import { signInWithApple, type AppleAccount } from '../services/appleAuth';
import { authErrorCode, authService, SignInProvider, signInMethodsRefusal } from '../../../services/api/auth';
import { methodLabel, signInHint } from '../signInMethods';
import { useToastStore } from '../../../store/useToastStore';
import type { AuthStep } from './useLoginFlow';
import { apiMessage } from '../../../lib/apiError';

interface ProviderSignInDeps {
  setLoading: (loading: boolean) => void;
  setEmail: (email: string) => void;
  setStep: (step: AuthStep) => void;
}

export function useProviderSignIn({ setLoading, setEmail, setStep }: ProviderSignInDeps) {
  const { setIsLoggedIn, setIsRegistering, setUserData, setTokens, setUserStatus } = useUserStore();
  const { showToast } = useToastStore();

  useEffect(() => {
    initializeGoogleSignIn();
  }, []);

  /** Signs in (or starts the sign-up) with the Google account or Apple ID the user picked. */
  const continueWithProvider = async (provider: SignInProvider, account: GoogleAccount | AppleAccount) => {
    const label = methodLabel[provider];
    try {
      setLoading(true);
      const res = await authService.providerSignIn(provider, account.idToken);
      if (res.status === 'signed_in') {
        await setTokens(res.token, res.refresh_token);
        setUserData({ ...mapUserResponseToData(res.user), authMethod: provider });
        setUserStatus(res.user.status);
        setIsLoggedIn(true);
      } else {
        // No account yet: onboarding finishes the sign-up with the signup token.
        setUserData({
          authMethod: provider,
          signupToken: res.signup.signup_token,
          email: res.signup.email,
          fullName: res.signup.full_name || account.name || undefined,
          dateOfBirth: undefined, // Force identity screen to show
        });
        setIsRegistering(true);
      }
    } catch (error: any) {
      const refusal = signInMethodsRefusal(error);
      if (refusal?.code === 'provider_not_linked') {
        // The email has an account that has not connected this provider.
        setEmail(account.email);
        if (refusal.methods.includes('password')) {
          setStep('PASSWORD_LOGIN');
          showToast(`This email signs in with a password. Sign in, then connect ${label} in Settings.`, 'info');
        } else {
          showToast(`This email has an account. ${signInHint(refusal.methods)}`, 'info');
        }
      } else if (authErrorCode(error) === 'invalid_token') {
        showToast(`${label} sign-in could not be verified. Try again.`, 'error');
      } else {
        showToast(apiMessage(error, error?.message || `Something went wrong with ${label} sign-in`), 'error');
        console.error(`${label} Sign-In Error:`, error);
      }
    } finally {
      setLoading(false);
    }
  };

  const continueWithGoogle = (account: GoogleAccount) => continueWithProvider('google', account);

  /** The app's own Google button (the phones): the native account picker first. */
  const handleGoogleLogin = async () => {
    let account: GoogleAccount | null;
    try {
      setLoading(true);
      account = await signInWithGoogle();
    } catch (error: any) {
      if (error.message !== 'cancelled') {
        showToast(error.message || 'Something went wrong with Google Sign-In', 'error');
        console.error('Google Sign-In Error:', error);
      }
      return;
    } finally {
      setLoading(false);
    }
    if (account) await continueWithGoogle(account);
  };

  /** Apple's button: Apple's sheet (the web: its popup, opened from the click) first. */
  const handleAppleLogin = async () => {
    let account: AppleAccount | null;
    try {
      setLoading(true);
      account = await signInWithApple();
    } catch (error: any) {
      showToast(error.message || 'Something went wrong with Apple sign-in', 'error');
      console.error('Apple Sign-In Error:', error);
      return;
    } finally {
      setLoading(false);
    }
    if (account) await continueWithProvider('apple', account);
  };

  return { continueWithGoogle, handleGoogleLogin, handleAppleLogin };
}
