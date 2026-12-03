import React from 'react';
import { View, Text, ScrollView, KeyboardAvoidingView, Platform, TouchableOpacity } from 'react-native';
import { ChevronLeft } from 'lucide-react-native';
import { ScreenLayout } from '../../../shared/components/layout/ScreenLayout';
import { useTheme } from '../../../shared/hooks/useTheme';
import { useLoginFlow } from '../hooks/useLoginFlow';
import { LoginLanding } from '../components/LoginLanding';
import { LoginStepBody } from '../components/LoginStepBody';
import { LoginStepButton } from '../components/LoginStepButton';
import TurnstileWidget from '../turnstile/TurnstileWidget';
import { styles } from './LoginScreen.styles';

export default function LoginScreen() {
  const { colors } = useTheme();
  const flow = useLoginFlow();
  const { step, setStep } = flow;

  const getHeaderTitle = () => {
    switch (step) {
      case 'EMAIL_INPUT': return 'Sign in or sign up';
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

  if (step === 'LANDING') {
    return (
      <LoginLanding
        loading={flow.loading}
        appleSignInAvailable={flow.appleSignInAvailable}
        handleAppleLogin={flow.handleAppleLogin}
        handleGoogleLogin={flow.handleGoogleLogin}
        continueWithGoogle={flow.continueWithGoogle}
        onContinueWithEmail={() => setStep('EMAIL_INPUT')}
      />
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
          <LoginStepBody flow={flow} />
          {/* Out of sight unless Cloudflare asks the user to tap. */}
          <TurnstileWidget slot={flow.turnstile} />
        </ScrollView>
        <View style={styles.footer}>
          <LoginStepButton flow={flow} />
        </View>
      </KeyboardAvoidingView>
    </ScreenLayout>
  );
}
