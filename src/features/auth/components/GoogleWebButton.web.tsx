import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useTheme } from '../../../shared/hooks/useTheme';
import { font, lightColors, radius } from '../../../shared/theme/theme';
import { useToastStore } from '../../../store/useToastStore';
import { loadGoogleIdentity, onGoogleCredential } from '../services/googleAuth.web';
import type { GoogleWebButtonProps } from './GoogleWebButton';

/** Google renders its button 200 to 400 px wide, and 40 px tall when large. */
const GOOGLE_MIN_WIDTH = 200;
const GOOGLE_MAX_WIDTH = 400;
const GOOGLE_LARGE_HEIGHT = 40;
/** The landing's buttons are this tall. */
const FULL_HEIGHT = 54;

/**
 * Google's "Sign in with Google" button. The account the user picks comes
 * back to onAccount, with the ID token the server verifies.
 *
 * Full size, it looks like the app's other buttons: Google's own button, at
 * most 40 px tall, is laid invisibly over the app's pill and stretched to
 * cover it, so a tap still goes to Google.
 */
export default function GoogleWebButton({ onAccount, compact }: GoogleWebButtonProps) {
  const { isDark, colors } = useTheme();
  const host = useRef<HTMLElement | null>(null);
  const [width, setWidth] = useState(0);
  const handler = useRef(onAccount);
  handler.current = onAccount;
  const googleWidth = Math.round(Math.max(GOOGLE_MIN_WIDTH, Math.min(GOOGLE_MAX_WIDTH, width)));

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
          width: googleWidth,
        });
      })
      .catch(() => useToastStore.getState().showToast('Google sign-in could not load. Check your connection.', 'error'));
    return () => {
      live = false;
    };
  }, [width, googleWidth, isDark, compact]);

  // The credential goes to the button on screen.
  useEffect(() => {
    onGoogleCredential((account) => handler.current(account));
    return () => onGoogleCredential(null);
  }, []);

  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);
  // react-native-web hands the DOM element to the ref.
  const hostRef = (el: View | null) => {
    host.current = el as unknown as HTMLElement | null;
  };

  if (compact) {
    return <View onLayout={onLayout} style={[styles.host, styles.compact]} ref={hostRef} />;
  }

  return (
    <View onLayout={onLayout} style={[styles.pill, { backgroundColor: colors.white, borderColor: colors.border }]}>
      <View style={styles.face} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <GoogleLogo />
        <Text style={styles.label}>Continue with Google</Text>
      </View>
      {width > 0 && (
        <View
          ref={hostRef}
          style={[
            styles.overlay,
            {
              width: googleWidth,
              marginLeft: -googleWidth / 2,
              transform: [{ scaleX: width / googleWidth }, { scaleY: FULL_HEIGHT / GOOGLE_LARGE_HEIGHT }],
            },
          ]}
        />
      )}
    </View>
  );
}

/** Google's "G", in its colours, as its brand guidelines ask. */
function GoogleLogo() {
  return (
    <Svg width={20} height={20} viewBox="0 0 48 48">
      <Path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <Path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <Path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <Path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </Svg>
  );
}

const styles = StyleSheet.create({
  host: { alignItems: 'center', justifyContent: 'center' },
  compact: { width: 200, minHeight: 32 },
  pill: {
    alignSelf: 'stretch',
    height: FULL_HEIGHT,
    borderRadius: radius.pill,
    borderWidth: 1,
    overflow: 'hidden',
  },
  face: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  // The pill is white in both themes, so its content uses the dark ink.
  label: {
    ...font('extrabold', 15),
    color: lightColors.text,
  },
  overlay: {
    position: 'absolute',
    left: '50%',
    top: (FULL_HEIGHT - 2 - GOOGLE_LARGE_HEIGHT) / 2,
    height: GOOGLE_LARGE_HEIGHT,
    opacity: 0,
  },
});
