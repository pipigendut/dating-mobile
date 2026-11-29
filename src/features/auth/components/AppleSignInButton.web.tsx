import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useTheme } from '../../../shared/hooks/useTheme';
import { useToastStore } from '../../../store/useToastStore';
import { loadAppleId, useAppleNonceReady } from '../services/appleAuth.web';
import type { AppleSignInButtonProps } from './AppleSignInButton';

const APPLE_LOGO =
  'M16.37 12.73c-.03-2.6 2.12-3.85 2.22-3.91-1.21-1.77-3.09-2.01-3.76-2.04-1.6-.16-3.12.94-3.93.94-.81 0-2.06-.92-3.39-.9-1.74.03-3.35 1.01-4.25 2.57-1.81 3.14-.46 7.8 1.3 10.35.86 1.25 1.89 2.65 3.24 2.6 1.3-.05 1.79-.84 3.36-.84 1.57 0 2.01.84 3.38.81 1.4-.02 2.29-1.27 3.14-2.53.99-1.45 1.4-2.85 1.42-2.92-.03-.01-2.72-1.04-2.75-4.13zM13.78 5.09c.72-.87 1.2-2.07 1.07-3.28-1.03.04-2.28.69-3.02 1.56-.66.77-1.24 2-1.09 3.18 1.15.09 2.32-.58 3.04-1.46z';

/**
 * A button in Apple's style (white on the dark theme, black on the light
 * one): Apple's logo and "Continue with Apple". It waits until Sign in with
 * Apple JS has loaded and the server's nonce for the next sign-in is in, so
 * the click opens Apple's popup right away.
 */
export default function AppleSignInButton({ onPress, compact, disabled }: AppleSignInButtonProps) {
  const { isDark } = useTheme();
  const [ready, setReady] = useState(false);
  const nonceReady = useAppleNonceReady();

  useEffect(() => {
    let live = true;
    loadAppleId()
      .then(() => live && setReady(true))
      .catch((error: Error) => useToastStore.getState().showToast(error.message, 'error'));
    return () => {
      live = false;
    };
  }, []);

  const ink = isDark ? '#000000' : '#FFFFFF';
  const label = compact ? 'Sign in with Apple' : 'Continue with Apple';
  const off = disabled || !ready || !nonceReady;

  return (
    <Pressable
      onPress={onPress}
      disabled={off}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: off }}
      style={[styles.button, compact ? styles.compact : styles.full, { backgroundColor: isDark ? '#FFFFFF' : '#000000' }, off && styles.off]}
    >
      <Svg width={compact ? 14 : 20} height={compact ? 14 : 20} viewBox="0 0 24 24" fill={ink} accessibilityElementsHidden importantForAccessibility="no">
        <Path d={APPLE_LOGO} />
      </Svg>
      <Text style={[styles.text, compact ? styles.compactText : styles.fullText, { color: ink }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderRadius: 999 },
  // As tall as Google's button next to it (40) plus room for a finger.
  full: { alignSelf: 'stretch', height: 44, gap: 8 },
  compact: { width: 200, height: 32, gap: 5 },
  off: { opacity: 0.6 },
  // Apple's buttons use the system font.
  text: { fontFamily: '-apple-system, BlinkMacSystemFont, "Helvetica Neue", Helvetica, Arial, sans-serif', fontWeight: '600' },
  fullText: { fontSize: 16, letterSpacing: -0.2 },
  compactText: { fontSize: 14 },
});
