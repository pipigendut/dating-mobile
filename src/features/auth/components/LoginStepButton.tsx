/** The footer action of an email sign-in step, or the provider buttons for an account without a password. */
import React from 'react';
import { View, Text, Platform } from 'react-native';
import { Button } from '../../../shared/components/ui/Button';
import { googleSignInAvailable } from '../services/googleAuth';
import GoogleWebButton from './GoogleWebButton';
import AppleSignInButton from './AppleSignInButton';
import { elsewhereHint } from '../signInMethods';
import { WEB_URL } from '../../../lib/appLinks';
import { useTheme } from '../../../shared/hooks/useTheme';
import { CODE_LENGTH, MIN_PASSWORD, type LoginFlow } from '../hooks/useLoginFlow';
import { styles } from '../screens/LoginScreen.styles';

export function LoginStepButton({ flow }: { flow: LoginFlow }) {
  const { colors } = useTheme();
  const {
    step,
    email,
    password,
    loading,
    code,
    appleSignInAvailable,
    providerMethods,
    handleContinueEmail,
    handleVerifyEmail,
    handleResetPassword,
    handleLogin,
    handleRegister,
    continueWithGoogle,
    handleGoogleLogin,
    handleAppleLogin,
  } = flow;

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

  return renderStepButton();
}
