/** The body of an email sign-in step: its intro and the email, password or code fields it asks for. */
import React from 'react';
import { View, Text, TextInput, TouchableOpacity } from 'react-native';
import { Mail, Eye, EyeOff, Lock, KeyRound, LucideIcon } from 'lucide-react-native';
import { EmailCodePurpose } from '../../../services/api/auth';
import { methodLabel } from '../signInMethods';
import { useTheme } from '../../../shared/hooks/useTheme';
import { CODE_LENGTH, MIN_PASSWORD, type LoginFlow } from '../hooks/useLoginFlow';
import { styles } from '../screens/LoginScreen.styles';

export function LoginStepBody({ flow }: { flow: LoginFlow }) {
  const { colors } = useTheme();
  const {
    step,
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
    providerMethods,
    sendCode,
    handleForgotPassword,
  } = flow;
  // Same test as the Continue button.
  const emailEntered = email.includes('@');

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
              <TouchableOpacity
                onPress={handleForgotPassword}
                disabled={loading || !emailEntered}
                style={styles.forgotButton}
                accessibilityRole="button"
                accessibilityHint="Emails a code for choosing a new password"
              >
                <Text style={[styles.forgotPassword, { color: emailEntered ? colors.primaryText : colors.textSecondary }]}>Forgot password?</Text>
              </TouchableOpacity>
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

  return renderStepBody();
}
