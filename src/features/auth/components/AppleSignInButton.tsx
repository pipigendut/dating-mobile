import React from 'react';
import { StyleSheet, View } from 'react-native';
import * as AppleAuthentication from 'expo-apple-authentication';

import { useTheme } from '../../../shared/hooks/useTheme';

export interface AppleSignInButtonProps {
  /** Calls signInWithApple; on the web straight from the click. */
  onPress: () => void;
  /** A smaller button, for a row in Settings. */
  compact?: boolean;
  disabled?: boolean;
}

const FULL_HEIGHT = 54;
const COMPACT_HEIGHT = 32;

/**
 * Apple's own button (Apple's guidelines ask for it): white on the dark
 * theme, black on the light one.
 */
export default function AppleSignInButton({ onPress, compact, disabled }: AppleSignInButtonProps) {
  const { isDark } = useTheme();
  return (
    <View style={disabled && styles.disabled} pointerEvents={disabled ? 'none' : 'auto'}>
      <AppleAuthentication.AppleAuthenticationButton
        buttonType={compact ? AppleAuthentication.AppleAuthenticationButtonType.SIGN_IN : AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
        buttonStyle={isDark ? AppleAuthentication.AppleAuthenticationButtonStyle.WHITE : AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
        cornerRadius={(compact ? COMPACT_HEIGHT : FULL_HEIGHT) / 2}
        style={compact ? styles.compact : styles.full}
        onPress={onPress}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  full: { alignSelf: 'stretch', height: FULL_HEIGHT },
  compact: { width: 200, height: COMPACT_HEIGHT },
  disabled: { opacity: 0.6 },
});
