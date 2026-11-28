import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, KeyboardAvoidingView, Platform, TextInput, TouchableOpacity, StatusBar, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useUserStore } from '../../../store/useUserStore';
import { Mail, ChevronLeft, Eye, EyeOff, Heart, Lock, LucideIcon } from 'lucide-react-native';
import { Button } from '../../../shared/components/ui/Button';
import { mapUserResponseToData } from '../../../utils/userMapper';
import { LinearGradient } from 'expo-linear-gradient';
import { googleSignInAvailable, initializeGoogleSignIn, signInWithGoogle } from '../services/googleAuth';
import { authErrorCode, authService, SignInMethod, signInMethodsRefusal } from '../../../services/api/auth';
import { methodLabel, signInHint } from '../signInMethods';
import { useToastStore } from '../../../store/useToastStore';
import { ScreenLayout } from '../../../shared/components/layout/ScreenLayout';
import { useTheme } from '../../../shared/hooks/useTheme';
import { font, glass, lightColors, radius } from '../../../shared/theme/theme';
import Svg, { Path } from 'react-native-svg';

// The server refuses shorter passwords.
const MIN_PASSWORD = 8;

// USE_PROVIDER: the email's account has no password; it signs in with Google or Apple.
type AuthStep = 'LANDING' | 'EMAIL_INPUT' | 'PASSWORD_LOGIN' | 'PASSWORD_SIGNUP' | 'USE_PROVIDER';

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
  const [focusedField, setFocusedField] = useState<'email' | 'password' | null>(null);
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
        setStep('PASSWORD_SIGNUP');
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
      setUserData({ email: normalizedEmail, password, authMethod: 'email' });
      setIsRegistering(true);
    } catch (error: any) {
      showToast(error.message || 'Registration failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    let account;
    try {
      setLoading(true);
      account = await signInWithGoogle();
      if (!account) return; // cancelled

      const res = await authService.providerSignIn('google', account.idToken);
      if (res.status === 'signed_in') {
        await setTokens(res.token, res.refresh_token);
        setUserData({ ...mapUserResponseToData(res.user), authMethod: 'google' });
        setUserStatus(res.user.status);
        setIsLoggedIn(true);
      } else {
        // No account yet: onboarding finishes the sign-up with the signup token.
        setUserData({
          authMethod: 'google',
          signupToken: res.signup.signup_token,
          email: res.signup.email,
          fullName: res.signup.full_name || account.name || undefined,
          dateOfBirth: undefined, // Force identity screen to show
        });
        setIsRegistering(true);
      }
    } catch (error: any) {
      const refusal = signInMethodsRefusal(error);
      if (refusal?.code === 'provider_not_linked' && account) {
        // The email has an account that has not connected Google.
        setEmail(account.email);
        if (refusal.methods.includes('password')) {
          setStep('PASSWORD_LOGIN');
          showToast('This email signs in with a password. Sign in, then connect Google in Settings.', 'info');
        } else {
          showToast(`This email has an account. ${signInHint(refusal.methods)}`, 'info');
        }
      } else if (authErrorCode(error) === 'invalid_token') {
        showToast('Google sign-in could not be verified. Try again.', 'error');
      } else if (error.message !== 'cancelled') {
        showToast(error.response?.data?.message || error.message || 'Something went wrong with Google Sign-In', 'error');
        console.error('Google Sign-In Error:', error);
      }
    } finally {
      setLoading(false);
    }
  };

  const getHeaderTitle = () => {
    switch (step) {
      case 'EMAIL_INPUT': return 'Sign Up';
      case 'PASSWORD_LOGIN': return 'Sign In';
      case 'PASSWORD_SIGNUP': return 'Create Account';
      case 'USE_PROVIDER': return 'Sign In';
      default: return '';
    }
  };

  const handleBack = () => {
    if (step === 'EMAIL_INPUT') setStep('LANDING');
    else if (step === 'PASSWORD_LOGIN' || step === 'PASSWORD_SIGNUP' || step === 'USE_PROVIDER') setStep('EMAIL_INPUT');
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

  const fieldStyle = (field: 'email' | 'password') => [
    styles.field,
    { backgroundColor: colors.surface, borderColor: focusedField === field ? colors.primary : colors.border },
  ];

  const renderPasswordField = (placeholder: string) => (
    <View style={[fieldStyle('password'), styles.passwordField]}>
      <TextInput
        style={[styles.input, styles.passwordInput, { color: colors.text }]}
        placeholder={placeholder}
        placeholderTextColor={colors.textSecondary}
        secureTextEntry={!showPassword}
        autoFocus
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
                onPress={() => { }}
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
      case 'USE_PROVIDER':
        return providerMethods.includes('google') && googleSignInAvailable ? (
          <Button title="Continue with Google" onPress={handleGoogleLogin} loading={loading} />
        ) : null;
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
              {googleSignInAvailable && (
                <>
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
