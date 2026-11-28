import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import * as AppleAuthentication from 'expo-apple-authentication';

import { appleSignInOffered, emailFromIdToken, joinName, type AppleAccount } from './appleAccount';

export type { AppleAccount } from './appleAccount';

/**
 * Whether this device offers Sign in with Apple: iOS only (see
 * appleSignInOffered), when the device supports it.
 */
export function useAppleSignInAvailable(): boolean {
  const [available, setAvailable] = useState(false);
  useEffect(() => {
    if (!appleSignInOffered(Platform.OS, '')) return;
    let live = true;
    AppleAuthentication.isAvailableAsync().then((yes) => live && setAvailable(yes));
    return () => {
      live = false;
    };
  }, []);
  return available;
}

/** Asks for the user's Apple ID. Resolves null when the user cancels. */
export const signInWithApple = async (): Promise<AppleAccount | null> => {
  try {
    const credential = await AppleAuthentication.signInAsync({
      requestedScopes: [AppleAuthentication.AppleAuthenticationScope.FULL_NAME, AppleAuthentication.AppleAuthenticationScope.EMAIL],
    });
    if (!credential.identityToken) throw new Error('Apple did not return an identity token');
    return {
      idToken: credential.identityToken,
      // Apple gives credential.email on the first sign-in only; the token always has it.
      email: emailFromIdToken(credential.identityToken),
      name: joinName(credential.fullName?.givenName, credential.fullName?.familyName),
    };
  } catch (error: any) {
    if (error.code === 'ERR_REQUEST_CANCELED') return null;
    throw error;
  }
};
