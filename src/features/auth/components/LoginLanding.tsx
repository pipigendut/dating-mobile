/** The sign-in landing: the hero, Apple and Google sign-in, and the way into the email flow. */
import React from 'react';
import { View, Text, Platform, TouchableOpacity, StatusBar } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Mail } from 'lucide-react-native';
import Svg, { Path } from 'react-native-svg';
import { Button } from '../../../shared/components/ui/Button';
import { googleSignInAvailable, type GoogleAccount } from '../services/googleAuth';
import GoogleWebButton from './GoogleWebButton';
import AppleSignInButton from './AppleSignInButton';
import { LandingHero } from './LandingHero';
import { openPage, PRIVACY_URL, TERMS_URL } from '../../../lib/legal';
import { useTheme } from '../../../shared/hooks/useTheme';
import { lightColors } from '../../../shared/theme/theme';
import { styles } from '../screens/LoginScreen.styles';

interface LoginLandingProps {
  loading: boolean;
  appleSignInAvailable: boolean;
  handleAppleLogin: () => void;
  handleGoogleLogin: () => void;
  continueWithGoogle: (account: GoogleAccount) => void;
  onContinueWithEmail: () => void;
}

export function LoginLanding({
  loading,
  appleSignInAvailable,
  handleAppleLogin,
  handleGoogleLogin,
  continueWithGoogle,
  onContinueWithEmail,
}: LoginLandingProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar barStyle="light-content" />
      <LandingHero topInset={insets.top} />

      <View style={[styles.landingBody, { paddingBottom: insets.bottom + 16 }]}>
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
            title="Continue with Email"
            onPress={onContinueWithEmail}
            style={styles.landingButton}
            icon={<Mail size={20} color={colors.white} strokeWidth={2.2} style={styles.buttonIcon} />}
          />
        </View>

        <Text style={[styles.terms, { color: colors.textSecondary }]}>
          By continuing, you agree to our{' '}
          <Text style={[styles.link, { color: colors.primaryText }]} onPress={() => openPage(TERMS_URL)} accessibilityRole="link">
            Terms of Service
          </Text>{' '}
          and{' '}
          <Text style={[styles.link, { color: colors.primaryText }]} onPress={() => openPage(PRIVACY_URL)} accessibilityRole="link">
            Privacy Policy
          </Text>
        </Text>
      </View>
    </View>
  );
}
