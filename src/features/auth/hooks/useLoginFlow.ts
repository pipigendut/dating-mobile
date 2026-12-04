/** The email sign-in and sign-up flow: its steps, fields, emailed codes and the provider sign-in it falls back to. */
import { useState } from 'react';
import { useUserStore } from '../../../store/useUserStore';
import { mapUserResponseToData } from '../../../utils/userMapper';
import { useAppleSignInAvailable } from '../services/appleAuth';
import { authErrorCode, authService, EmailCodePurpose, SignInMethod, signInMethodsRefusal } from '../../../services/api/auth';
import { useCountdown } from '../useCountdown';
import { signInHint } from '../signInMethods';
import { useToastStore } from '../../../store/useToastStore';
import { useProviderSignIn } from './useProviderSignIn';
import { apiMessage } from '../../../lib/apiError';
import { TurnstileSlot } from '../turnstile/turnstileSlot';

// The server refuses shorter passwords.
export const MIN_PASSWORD = 8;

// VERIFY_EMAIL: a new email proves it is the user's with an emailed code.
// USE_PROVIDER: the email's account has no password; it signs in with Google or Apple.
// RESET_PASSWORD: an emailed code and a new password.
export type AuthStep = 'LANDING' | 'EMAIL_INPUT' | 'VERIFY_EMAIL' | 'PASSWORD_LOGIN' | 'PASSWORD_SIGNUP' | 'USE_PROVIDER' | 'RESET_PASSWORD';

export const CODE_LENGTH = 6;

export function useLoginFlow() {
  const { setIsLoggedIn, setIsRegistering, setUserData, setTokens, setUserStatus } = useUserStore();
  const [step, setStep] = useState<AuthStep>('LANDING');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [focusedField, setFocusedField] = useState<'email' | 'password' | 'code' | null>(null);
  // The emailed code being entered, when another can be asked, and the token
  // a verified sign-up email earned.
  const [code, setCode] = useState('');
  const [resendAt, setResendAt] = useState<string | null>(null);
  const [emailToken, setEmailToken] = useState<string | null>(null);
  const resendIn = useCountdown(resendAt);
  const appleSignInAvailable = useAppleSignInAvailable();
  // How the account of the entered email signs in, for USE_PROVIDER.
  const [providerMethods, setProviderMethods] = useState<SignInMethod[]>([]);
  // Looking up the email, signing in with a password and emailing a code
  // each need a Turnstile token; the screen renders the widget that solves them (TurnstileWidget).
  const [turnstile] = useState(() => new TurnstileSlot());

  const { showToast } = useToastStore();

  /** A Turnstile token for one request; null, after telling the user, when the check failed. */
  const turnstileToken = async (): Promise<string | undefined | null> => {
    try {
      return await turnstile.token();
    } catch (error: any) {
      showToast(error.message, 'error');
      return null;
    }
  };

  const handleContinueEmail = async () => {
    if (!email) return;
    const normalizedEmail = email.toLowerCase().trim();
    try {
      setLoading(true);
      const captcha = await turnstileToken();
      if (captcha === null) return;
      const { exists, methods } = await authService.checkEmail(normalizedEmail, captcha);
      if (!exists) {
        if (await sendCode('sign_up')) setStep('VERIFY_EMAIL');
      } else if (methods.includes('password')) {
        setStep('PASSWORD_LOGIN');
      } else {
        setProviderMethods(methods);
        setStep('USE_PROVIDER');
      }
    } catch (error: any) {
      showToast(apiMessage(error, 'Failed to check email'), 'error');
    } finally {
      setLoading(false);
    }
  };

  /** Emails a code to the entered address; false when it could not. */
  const sendCode = async (purpose: EmailCodePurpose): Promise<boolean> => {
    try {
      setLoading(true);
      const captcha = await turnstileToken();
      if (captcha === null) return false;
      const sent = await authService.requestEmailCode(email.toLowerCase().trim(), purpose, captcha);
      setResendAt(sent.resend_at);
      setCode('');
      return true;
    } catch (error: any) {
      const retryAfter = error?.response?.data?.errors?.retry_after;
      if (authErrorCode(error) === 'code_cooldown' && retryAfter) {
        // A code went out a moment ago: it still works.
        setResendAt(new Date(Date.now() + retryAfter * 1000).toISOString());
        return true;
      }
      const refusal = signInMethodsRefusal(error);
      if (refusal?.code === 'email_registered') {
        showToast(`This email already has an account. ${signInHint(refusal.methods)}`, 'info');
      } else if (refusal?.code === 'password_not_set') {
        showToast(`This email is registered with another sign-in method. ${signInHint(refusal.methods)}`, 'error');
      } else {
        showToast(apiMessage(error, 'Could not send the code'), 'error');
      }
      return false;
    } finally {
      setLoading(false);
    }
  };

  const codeError = (error: any) => {
    switch (authErrorCode(error)) {
      case 'code_invalid':
        return 'That code is wrong or expired.';
      case 'too_many_attempts':
        return 'Too many wrong codes. Ask for a new one.';
      default:
        return apiMessage(error, 'Something went wrong');
    }
  };

  const handleVerifyEmail = async () => {
    try {
      setLoading(true);
      const { email_token } = await authService.verifyEmailCode(email.toLowerCase().trim(), code);
      setEmailToken(email_token);
      setStep('PASSWORD_SIGNUP');
    } catch (error: any) {
      showToast(codeError(error), 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (await sendCode('password_reset')) {
      setPassword('');
      setStep('RESET_PASSWORD');
      showToast('If this email has an account, a code is on its way.', 'info');
    }
  };

  const handleResetPassword = async () => {
    try {
      setLoading(true);
      await authService.resetPassword(email.toLowerCase().trim(), code, password);
      showToast('Password changed. Signing you in…', 'success');
    } catch (error: any) {
      showToast(codeError(error), 'error');
      setLoading(false);
      return;
    }
    await handleLogin();
  };

  const handleLogin = async () => {
    try {
      setLoading(true);
      const captcha = await turnstileToken();
      if (captcha === null) return;
      const normalizedEmail = email.toLowerCase().trim();
      console.log('[LoginScreen] Attempting login for:', normalizedEmail);
      const response = await authService.login({ email: normalizedEmail, password }, captcha);
      await setTokens(response.token, response.refresh_token);

      const mappedUser = mapUserResponseToData(response.user);
      setUserData({
        ...mappedUser,
        authMethod: 'email',
        email,
      });
      setUserStatus(response.user.status);
      setIsLoggedIn(true);
    } catch (error: any) {
      const refusal = signInMethodsRefusal(error);
      if (refusal?.code === 'password_not_set') {
        setProviderMethods(refusal.methods);
        setStep('USE_PROVIDER');
      } else {
        showToast(apiMessage(error, 'Login failed'), 'error');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async () => {
    try {
      setLoading(true);
      const normalizedEmail = email.toLowerCase().trim();
      console.log('[LoginScreen] Transitioning to registration for:', normalizedEmail);
      // Registration complete only at the end of onboarding now
      setUserData({ email: normalizedEmail, password, authMethod: 'email', emailToken: emailToken ?? undefined });
      setIsRegistering(true);
    } catch (error: any) {
      showToast(error.message || 'Registration failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  const { continueWithGoogle, handleGoogleLogin, handleAppleLogin } = useProviderSignIn({
    setLoading,
    setEmail,
    setStep,
  });

  return {
    step,
    setStep,
    email,
    setEmail,
    password,
    setPassword,
    showPassword,
    setShowPassword,
    loading,
    focusedField,
    setFocusedField,
    code,
    setCode,
    resendIn,
    appleSignInAvailable,
    providerMethods,
    turnstile,
    sendCode,
    handleContinueEmail,
    handleVerifyEmail,
    handleForgotPassword,
    handleResetPassword,
    handleLogin,
    handleRegister,
    continueWithGoogle,
    handleGoogleLogin,
    handleAppleLogin,
  };
}

export type LoginFlow = ReturnType<typeof useLoginFlow>;
