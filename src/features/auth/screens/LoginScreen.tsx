import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, KeyboardAvoidingView, Platform, TextInput, TouchableOpacity, StatusBar, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useUserStore } from '../../../store/useUserStore';
import { Mail, ChevronLeft, Eye, EyeOff, Heart, Lock, KeyRound, LucideIcon } from 'lucide-react-native';
import { Button } from '../../../shared/components/ui/Button';
import { mapUserResponseToData } from '../../../utils/userMapper';
import { LinearGradient } from 'expo-linear-gradient';
import { googleSignInAvailable, initializeGoogleSignIn, signInWithGoogle, type GoogleAccount } from '../services/googleAuth';
import GoogleWebButton from '../components/GoogleWebButton';
import { signInWithApple, useAppleSignInAvailable, type AppleAccount } from '../services/appleAuth';
import AppleSignInButton from '../components/AppleSignInButton';
import { authErrorCode, authService, EmailCodePurpose, SignInMethod, SignInProvider, signInMethodsRefusal } from '../../../services/api/auth';
import { useCountdown } from '../useCountdown';
import { elsewhereHint, methodLabel, signInHint } from '../signInMethods';
import { WEB_URL } from '../../../lib/appLinks';
import { useToastStore } from '../../../store/useToastStore';
import { ScreenLayout } from '../../../shared/components/layout/ScreenLayout';
import { useTheme } from '../../../shared/hooks/useTheme';
import { font, glass, lightColors, radius } from '../../../shared/theme/theme';
import Svg, { Path } from 'react-native-svg';

// The server refuses shorter passwords.
const MIN_PASSWORD = 8;

// VERIFY_EMAIL: a new email proves it is the user's with an emailed code.
// USE_PROVIDER: the email's account has no password; it signs in with Google or Apple.
// RESET_PASSWORD: an emailed code and a new password.
type AuthStep = 'LANDING' | 'EMAIL_INPUT' | 'VERIFY_EMAIL' | 'PASSWORD_LOGIN' | 'PASSWORD_SIGNUP' | 'USE_PROVIDER' | 'RESET_PASSWORD';

const CODE_LENGTH = 6;

/** Stand-in for a photo: warm skin tones into deep red, the same in both themes. */
const HERO_GRADIENT = ['#D8CFC6', '#CDBFB2', '#8E3A34', '#3A1A1C'] as const;
const HERO_GRADIENT_STOPS = [0, 0.38, 0.78, 1] as const;

export default function LoginScreen() {
  const { colors } = useTheme();
  const { height: windowHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();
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

  useEffect(() => {
    initializeGoogleSignIn();
  }, []);

  const { showToast } = useToastStore();

  const handleContinueEmail = async () => {
    if (!email) return;
    const normalizedEmail = email.toLowerCase().trim();
    try {
      setLoading(true);
      const { exists, methods } = await authService.checkEmail(normalizedEmail);
      if (!exists) {
        if (await sendCode('sign_up')) setStep('VERIFY_EMAIL');
      } else if (methods.includes('password')) {
        setStep('PASSWORD_LOGIN');
      } else {
        setProviderMethods(methods);
        setStep('USE_PROVIDER');
      }
    } catch (error: any) {
      showToast(error.response?.data?.message || 'Failed to check email', 'error');
    } finally {
      setLoading(false);
    }
  };

  /** Emails a code to the entered address; false when it could not. */
  const sendCode = async (purpose: EmailCodePurpose): Promise<boolean> => {
    try {
      setLoading(true);
      const sent = await authService.requestEmailCode(email.toLowerCase().trim(), purpose);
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
      } else {
        showToast(error.response?.data?.message || 'Could not send the code', 'error');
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
        return error.response?.data?.message || 'Something went wrong';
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
      const normalizedEmail = email.toLowerCase().trim();
      console.log('[LoginScreen] Attempting login for:', normalizedEmail);
      const response = await authService.login({ email: normalizedEmail, password });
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
        showToast(error.response?.data?.message || 'Login failed', 'error');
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
        showToast(error.response?.data?.message || error.message || `Something went wrong with ${label} sign-in`, 'error');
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


  const getHeaderTitle = () => {
    switch (step) {
      case 'EMAIL_INPUT': return 'Sign Up';
      case 'PASSWORD_LOGIN': return 'Sign In';
      case 'PASSWORD_SIGNUP': return 'Create Account';
      case 'USE_PROVIDER': return 'Sign In';
      case 'VERIFY_EMAIL': return 'Verify Email';
      case 'RESET_PASSWORD': return 'Reset Password';
      default: return '';
    }
  };

  const handleBack = () => {
    if (step === 'EMAIL_INPUT') setStep('LANDING');
    else if (step === 'RESET_PASSWORD') setStep('PASSWORD_LOGIN');
    else setStep('EMAIL_INPUT');
  };

  const renderStepHeader = () => (
    <View style={styles.stepHeader}>
      <TouchableOpacity
        onPress={handleBack}
        style={[styles.backButton, { backgroundColor: colors.surface }]}
        accessibilityRole="button"
        accessibilityLabel="Back"
      >
        <ChevronLeft size={22} color={colors.text} strokeWidth={2.6} />
      </TouchableOpacity>
      <Text style={[styles.stepHeaderTitle, { color: colors.text }]} accessibilityRole="header">{getHeaderTitle()}</Text>
    </View>
  );

  const renderIntro = (Icon: LucideIcon, title: string, subtitle: string) => (
    <>
      <View style={[styles.iconTile, { backgroundColor: colors.primarySoft }]}>
        <Icon size={28} color={colors.primaryText} strokeWidth={2.2} />
      </View>
      <View style={styles.titleBlock}>
        <Text style={[styles.bigTitle, { color: colors.text }]}>{title}</Text>
        <Text style={[styles.secondaryText, { color: colors.textSecondary }]}>{subtitle}</Text>
      </View>
    </>
  );

  const fieldStyle = (field: 'email' | 'password' | 'code') => [
    styles.field,
    { backgroundColor: colors.surface, borderColor: focusedField === field ? colors.primary : colors.border },
  ];

  const renderCodeField = (purpose: EmailCodePurpose) => (
    <View style={styles.inputGroup}>
      <Text style={[styles.label, { color: colors.text }]}>Code</Text>
      <TextInput
        style={[fieldStyle('code'), styles.input, styles.codeInput, { color: colors.text }]}
        placeholder="123456"
        placeholderTextColor={colors.textSecondary}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="one-time-code"
        maxLength={CODE_LENGTH}
        autoFocus
        value={code}
        onChangeText={(text) => setCode(text.replace(/\D/g, ''))}
        onFocus={() => setFocusedField('code')}
        onBlur={() => setFocusedField(null)}
        accessibilityLabel="Code"
      />
      <TouchableOpacity
        onPress={() => sendCode(purpose)}
        disabled={resendIn > 0 || loading}
        style={styles.forgotButton}
        accessibilityRole="button"
      >
        <Text style={[styles.forgotPassword, { color: resendIn > 0 ? colors.textSecondary : colors.primaryText }]}>
          {resendIn > 0 ? `Send a new code in ${resendIn}s` : 'Send a new code'}
        </Text>
      </TouchableOpacity>
    </View>
  );

  const renderPasswordField = (placeholder: string, autoFocus = true) => (
    <View style={[fieldStyle('password'), styles.passwordField]}>
      <TextInput
        style={[styles.input, styles.passwordInput, { color: colors.text }]}
        placeholder={placeholder}
        placeholderTextColor={colors.textSecondary}
        secureTextEntry={!showPassword}
        autoFocus={autoFocus}
        value={password}
        onChangeText={setPassword}
        onFocus={() => setFocusedField('password')}
        onBlur={() => setFocusedField(null)}
        accessibilityLabel="Password"
      />
      <TouchableOpacity
        onPress={() => setShowPassword(!showPassword)}
        style={styles.eyeButton}
        accessibilityRole="button"
        accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
      >
        {showPassword ? <EyeOff size={20} color={colors.textSecondary} /> : <Eye size={20} color={colors.textSecondary} />}
      </TouchableOpacity>
    </View>
  );

  const renderStepBody = () => {
    switch (step) {
      case 'EMAIL_INPUT':
        return (
          <>
            {renderIntro(Mail, 'What’s your email?', 'We’ll check if you have an account')}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.text }]}>Email Address</Text>
              <TextInput
                style={[fieldStyle('email'), styles.input, { color: colors.text }]}
                placeholder="your@email.com"
                placeholderTextColor={colors.textSecondary}
                keyboardType="email-address"
                autoCapitalize="none"
                autoFocus
                value={email}
                onChangeText={setEmail}
                onFocus={() => setFocusedField('email')}
                onBlur={() => setFocusedField(null)}
                accessibilityLabel="Email Address"
              />
            </View>
          </>
        );

      case 'PASSWORD_LOGIN':
        return (
          <>
            {renderIntro(Lock, 'Enter your password', email)}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.text }]}>Password</Text>
              {renderPasswordField('Enter your password')}
              <TouchableOpacity
                onPress={handleForgotPassword}
                disabled={loading}
                style={styles.forgotButton}
                accessibilityRole="button"
              >
                <Text style={[styles.forgotPassword, { color: colors.primaryText }]}>Forgot password?</Text>
              </TouchableOpacity>
            </View>
          </>
        );

      case 'PASSWORD_SIGNUP':
        return (
          <>
            {renderIntro(Lock, 'Create a password', email)}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.text }]}>Password</Text>
              {renderPasswordField('Create a strong password')}
              <Text style={[styles.inputHint, { color: colors.textSecondary }]}>{`Must be at least ${MIN_PASSWORD} characters`}</Text>
            </View>

            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={[styles.cardTitle, { color: colors.text }]}>Next Steps:</Text>
              <Text style={[styles.cardItem, { color: colors.textSecondary }]}>• Complete your profile</Text>
              <Text style={[styles.cardItem, { color: colors.textSecondary }]}>• Add photos</Text>
              <Text style={[styles.cardItem, { color: colors.textSecondary }]}>• Start swiping!</Text>
            </View>
          </>
        );

      case 'VERIFY_EMAIL':
        return (
          <>
            {renderIntro(KeyRound, 'Check your email', `We sent a ${CODE_LENGTH}-digit code to ${email}. It expires in 10 minutes.`)}
            {renderCodeField('sign_up')}
          </>
        );

      case 'RESET_PASSWORD':
        return (
          <>
            {renderIntro(KeyRound, 'Choose a new password', `Enter the code we sent to ${email} and a new password. You'll be signed out of your other devices.`)}
            {renderCodeField('password_reset')}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.text }]}>New password</Text>
              {renderPasswordField('Create a strong password', false)}
              <Text style={[styles.inputHint, { color: colors.textSecondary }]}>{`Must be at least ${MIN_PASSWORD} characters`}</Text>
            </View>
          </>
        );

      case 'USE_PROVIDER':
        return renderIntro(
          Lock,
          `Sign in with ${providerMethods.map((m) => methodLabel[m]).join(' or ')}`,
          `${email} has no password: it signs in with ${providerMethods.map((m) => methodLabel[m]).join(' or ')}.`,
        );

      default:
        return null;
    }
  };

  const renderStepButton = () => {
    switch (step) {
      case 'EMAIL_INPUT':
        return (
          <Button
            title="Continue"
            onPress={handleContinueEmail}
            loading={loading}
            disabled={!email || !email.includes('@')}
          />
        );
      case 'PASSWORD_LOGIN':
        return (
          <Button
            title="Sign In"
            onPress={handleLogin}
            loading={loading}
            disabled={!password}
          />
        );
      case 'PASSWORD_SIGNUP':
        return (
          <Button
            title="Create Account"
            onPress={handleRegister}
            loading={loading}
            disabled={password.length < MIN_PASSWORD}
          />
        );
      case 'VERIFY_EMAIL':
        return (
          <Button title="Verify" onPress={handleVerifyEmail} loading={loading} disabled={code.length !== CODE_LENGTH} />
        );
      case 'RESET_PASSWORD':
        return (
          <Button
            title="Set New Password"
            onPress={handleResetPassword}
            loading={loading}
            disabled={code.length !== CODE_LENGTH || password.length < MIN_PASSWORD}
          />
        );
      case 'USE_PROVIDER': {
        const apple = providerMethods.includes('apple') && appleSignInAvailable;
        const google = providerMethods.includes('google') && googleSignInAvailable;
        if (!apple && !google) {
          return (
            <Text style={[styles.secondaryText, { color: colors.textSecondary }]} accessibilityRole="alert">
              {elsewhereHint(providerMethods, Platform.OS, WEB_URL.replace(/^https?:\/\//, ''))}
            </Text>
          );
        }
        return (
          <View style={styles.providerButtons}>
            {apple && <AppleSignInButton onPress={handleAppleLogin} disabled={loading} />}
            {google &&
              (Platform.OS === 'web' ? (
                <GoogleWebButton onAccount={continueWithGoogle} />
              ) : (
                <Button title="Continue with Google" onPress={handleGoogleLogin} loading={loading} />
              ))}
          </View>
        );
      }
      default:
        return null;
    }
  };

  if (step === 'LANDING') {
    const heroHeight = Math.min(440, Math.round(windowHeight * 0.52));

    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <StatusBar barStyle="light-content" />
        <ScrollView
          bounces={false}
          contentContainerStyle={[styles.landingScroll, { paddingBottom: insets.bottom + 16 }]}
        >
          <LinearGradient
            colors={HERO_GRADIENT}
            locations={HERO_GRADIENT_STOPS}
            start={{ x: 0.37, y: 0 }}
            end={{ x: 0.63, y: 1 }}
            style={[styles.hero, { height: heroHeight }]}
          >
            {/* Keeps the status bar readable on the light top of the hero. */}
            <LinearGradient
              colors={['rgba(0, 0, 0, 0.45)', 'rgba(0, 0, 0, 0)']}
              style={[styles.shadeTop, { height: insets.top + 100 }]}
            />
            <LinearGradient
              colors={['rgba(0, 0, 0, 0)', 'rgba(0, 0, 0, 0.4)', 'rgba(0, 0, 0, 0.88)']}
              locations={[0, 0.32, 1]}
              style={styles.shadeBottom}
            />
            <View style={styles.heroContent}>
              <View style={[styles.brandMark, { backgroundColor: colors.primary, shadowColor: colors.primary }]}>
                <Heart size={28} color={colors.white} fill={colors.white} strokeWidth={1.5} />
              </View>
              <View>
                <Text style={styles.heroTitle} accessibilityRole="header">Swipee</Text>
                <Text style={styles.heroSubtitle}>Find Your Perfect Match</Text>
              </View>
            </View>
          </LinearGradient>

          <View style={styles.landingBody}>
            <View style={styles.greeting}>
              <Text style={[styles.bigTitle, { color: colors.text }]}>Hi Swipeer</Text>
              <Text style={[styles.secondaryText, { color: colors.textSecondary }]}>Sign in to continue your journey</Text>
            </View>

            <View style={styles.landingActions}>
              {(appleSignInAvailable || googleSignInAvailable) && (
                <>
                  {/* Apple first, as Apple's guidelines ask. */}
                  {appleSignInAvailable && <AppleSignInButton onPress={handleAppleLogin} disabled={loading} />}
                  {googleSignInAvailable && (Platform.OS === 'web' ? (
                    <GoogleWebButton onAccount={continueWithGoogle} />
                  ) : (
                    <TouchableOpacity
                      style={[styles.googleButton, { backgroundColor: colors.white, borderColor: colors.border }, loading && styles.busy]}
                      onPress={handleGoogleLogin}
                      disabled={loading}
                      activeOpacity={0.85}
                      accessibilityRole="button"
                      accessibilityLabel="Continue with Google"
                      accessibilityState={{ disabled: loading, busy: loading }}
                    >
                      <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={lightColors.text} strokeWidth={2.6} strokeLinecap="round" accessibilityElementsHidden importantForAccessibility="no">
                        <Path d="M20 12a8 8 0 1 1-2.34-5.66" />
                        <Path d="M12 12h8" />
                      </Svg>
                      <Text style={styles.googleButtonText}>Continue with Google</Text>
                    </TouchableOpacity>
                  ))}

                  <View style={styles.divider} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                    <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
                    <Text style={[styles.dividerText, { color: colors.textSecondary }]}>or</Text>
                    <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
                  </View>
                </>
              )}

              <Button
                title="Sign Up with Email"
                onPress={() => setStep('EMAIL_INPUT')}
                style={styles.landingButton}
                icon={<Mail size={20} color={colors.white} strokeWidth={2.2} style={styles.buttonIcon} />}
              />
            </View>

            <Text style={[styles.terms, { color: colors.textSecondary }]}>
              By continuing, you agree to our{' '}
              <Text style={[styles.link, { color: colors.primaryText }]}>Terms of Service</Text> and{' '}
              <Text style={[styles.link, { color: colors.primaryText }]}>Privacy Policy</Text>
            </Text>
          </View>
        </ScrollView>
      </View>
    );
  }

  return (
    <ScreenLayout>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.container}
      >
        {renderStepHeader()}
        <ScrollView contentContainerStyle={styles.stepScroll} keyboardShouldPersistTaps="handled">
          {renderStepBody()}
        </ScrollView>
        <View style={styles.footer}>
          {renderStepButton()}
        </View>
      </KeyboardAvoidingView>
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  landingScroll: {
    flexGrow: 1,
  },
  hero: {
    borderBottomLeftRadius: radius.card,
    borderBottomRightRadius: radius.card,
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  shadeTop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  shadeBottom: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '55%',
  },
  heroContent: {
    paddingHorizontal: 24,
    paddingBottom: 28,
    gap: 12,
  },
  brandMark: {
    width: 56,
    height: 56,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.45,
    shadowRadius: 20,
  },
  heroTitle: {
    ...font('extrabold', 42, 46),
    letterSpacing: -1,
    color: glass.content,
  },
  heroSubtitle: {
    ...font('semibold', 17),
    color: glass.contentSecondary,
  },
  landingBody: {
    paddingTop: 26,
    paddingHorizontal: 20,
    gap: 22,
  },
  greeting: {
    gap: 4,
  },
  landingActions: {
    gap: 14,
  },
  googleButton: {
    height: 54,
    borderRadius: radius.pill,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  busy: {
    opacity: 0.6,
  },
  // The Google pill is white in both themes, so its content uses the dark ink.
  googleButtonText: {
    ...font('extrabold', 15),
    color: lightColors.text,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  dividerLine: {
    flex: 1,
    height: 1,
  },
  dividerText: {
    ...font('semibold', 13),
  },
  providerButtons: {
    gap: 14,
  },
  landingButton: {
    height: 54,
  },
  buttonIcon: {
    marginRight: 8,
  },
  terms: {
    ...font('regular', 12, 18),
    textAlign: 'center',
  },
  link: {
    ...font('bold', 12, 18),
  },
  stepHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 14,
    paddingBottom: 12,
    paddingHorizontal: 12,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepHeaderTitle: {
    ...font('extrabold', 17),
    flex: 1,
    textAlign: 'center',
    // Balances the back button so the title sits in the middle of the screen.
    marginRight: 44,
  },
  stepScroll: {
    flexGrow: 1,
    paddingTop: 18,
    paddingHorizontal: 20,
    paddingBottom: 24,
    gap: 22,
  },
  iconTile: {
    width: 60,
    height: 60,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  titleBlock: {
    gap: 6,
  },
  bigTitle: {
    ...font('extrabold', 28, 34),
    letterSpacing: -0.5,
  },
  secondaryText: {
    ...font('regular', 15, 22),
  },
  inputGroup: {
    gap: 8,
  },
  label: {
    ...font('bold', 13),
    paddingLeft: 4,
  },
  field: {
    height: 54,
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: 18,
  },
  passwordField: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingRight: 6,
  },
  input: {
    ...font('medium', 15),
  },
  passwordInput: {
    flex: 1,
  },
  eyeButton: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    justifyContent: 'center',
    alignItems: 'center',
  },
  forgotButton: {
    alignSelf: 'flex-end',
    minHeight: 44,
    paddingHorizontal: 4,
    justifyContent: 'center',
  },
  forgotPassword: {
    ...font('bold', 14),
  },
  codeInput: {
    ...font('bold', 22),
    letterSpacing: 8,
    textAlign: 'center',
  },
  inputHint: {
    ...font('regular', 13),
    paddingLeft: 4,
  },
  card: {
    padding: 18,
    borderRadius: radius.section,
    borderWidth: 1,
    gap: 6,
  },
  cardTitle: {
    ...font('bold', 16),
    marginBottom: 2,
  },
  cardItem: {
    ...font('regular', 14, 20),
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 16,
  },
});
