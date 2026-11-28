import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';

import { useTheme } from '../../../shared/hooks/useTheme';
import { useToastStore } from '../../../store/useToastStore';
import { loadGoogleIdentity, onGoogleCredential } from '../services/googleAuth.web';
import type { GoogleWebButtonProps } from './GoogleWebButton';

/**
 * Google's "Sign in with Google" button. The account the user picks comes
 * back to onAccount, with the ID token the server verifies.
 */
export default function GoogleWebButton({ onAccount, compact }: GoogleWebButtonProps) {
  const { isDark } = useTheme();
  const host = useRef<HTMLElement | null>(null);
  const [width, setWidth] = useState(0);
  const handler = useRef(onAccount);
  handler.current = onAccount;

  useEffect(() => {
    if (!width || !host.current) return;
    let live = true;
    loadGoogleIdentity()
      .then((google) => {
        if (!live || !host.current) return;
        host.current.innerHTML = '';
        google.accounts.id.renderButton(host.current, {
          type: 'standard',
          theme: isDark ? 'filled_black' : 'outline',
          size: compact ? 'medium' : 'large',
          text: compact ? 'signin_with' : 'continue_with',
          shape: 'pill',
          logo_alignment: 'center',
          // The app's UI is in English; Google would follow the browser's language.
          locale: 'en',
          // Google's button is 200 to 400 px wide.
          width: Math.round(Math.max(200, Math.min(400, width))),
        });
      })
      .catch(() => useToastStore.getState().showToast('Google sign-in could not load. Check your connection.', 'error'));
    return () => {
      live = false;
    };
  }, [width, isDark, compact]);

  // The credential goes to the button on screen.
  useEffect(() => {
    onGoogleCredential((account) => handler.current(account));
    return () => onGoogleCredential(null);
  }, []);

  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);

  return (
    <View
      onLayout={onLayout}
      style={[styles.host, compact ? styles.compact : styles.full]}
      // react-native-web hands the DOM element to the ref.
      ref={(el) => {
        host.current = el as unknown as HTMLElement | null;
      }}
    />
  );
}

const styles = StyleSheet.create({
  host: { alignItems: 'center', justifyContent: 'center' },
  full: { alignSelf: 'stretch', minHeight: 44 },
  compact: { width: 200, minHeight: 32 },
});
