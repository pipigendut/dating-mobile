import { useEffect, useSyncExternalStore } from 'react';

import { authService } from '../../../services/api/auth';
import { useToastStore } from '../../../store/useToastStore';
import { accountFromResponse, appleSignInOffered, type AppleAccount, type AppleSignInResponse } from './appleAccount';
import { createNonceSlot } from './appleNonce';

export type { AppleAccount } from './appleAccount';

// Sign in with Apple JS, in a popup. The Services ID is the client ID of the
// web app at Apple; Apple returns to WEB_URL, which the Services ID lists.
const SERVICES_ID = process.env.EXPO_PUBLIC_APPLE_SERVICES_ID || '';
const WEB_URL = process.env.EXPO_PUBLIC_WEB_URL || '';

const available = appleSignInOffered('web', SERVICES_ID);

/** Whether the web app offers Sign in with Apple: once a Services ID is configured. */
export function useAppleSignInAvailable(): boolean {
  return available;
}

interface AppleIdConfig {
  clientId: string;
  scope: string;
  redirectURI: string;
  usePopup: boolean;
  /** Copied as is into the identity token's nonce claim. */
  nonce: string;
}

interface AppleIdentity {
  auth: {
    init(config: AppleIdConfig): void;
    signIn(): Promise<AppleSignInResponse>;
  };
}

declare global {
  interface Window {
    AppleID?: AppleIdentity;
  }
}

let loading: Promise<AppleIdentity> | null = null;

/** Loads Sign in with Apple JS once. */
export function loadAppleId(): Promise<AppleIdentity> {
  loading ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js';
    script.async = true;
    script.onload = () => resolve(window.AppleID!);
    script.onerror = () => {
      loading = null;
      reject(new Error('Sign in with Apple could not load. Check your connection.'));
    };
    document.head.appendChild(script);
  });
  return loading;
}

// The server's nonce for the next popup, fetched before the click.
const nonces = createNonceSlot(authService.appleNonce, () =>
  useToastStore.getState().showToast('Sign in with Apple is not available right now. Try again later.', 'error'),
);

/** Whether a nonce is ready for the next sign-in; fetches one while the caller is mounted. */
export function useAppleNonceReady(): boolean {
  const ready = useSyncExternalStore(nonces.subscribe, () => nonces.current() !== null);
  useEffect(() => {
    void nonces.fill();
  }, []);
  return ready;
}

/**
 * Opens Apple's popup. Call it straight from the click (AppleSignInButton
 * waits for loadAppleId and a nonce): browsers block popups a page opens
 * later. Each call uses up the nonce; the next one is fetched meanwhile.
 * Resolves null when the user closes the popup.
 */
export const signInWithApple = async (): Promise<AppleAccount | null> => {
  const appleId = window.AppleID;
  const nonce = appleId ? nonces.take() : null;
  if (!appleId || !nonce) throw new Error('Sign in with Apple is still loading. Try again.');
  appleId.auth.init({ clientId: SERVICES_ID, scope: 'name email', redirectURI: WEB_URL, usePopup: true, nonce: nonce.nonce });
  try {
    return accountFromResponse(await appleId.auth.signIn());
  } catch (error: any) {
    if (error?.error === 'popup_closed_by_user' || error?.error === 'user_cancelled_authorize') return null;
    // Apple rejects with { error: code }.
    throw error instanceof Error ? error : new Error(`Sign in with Apple failed (${error?.error})`);
  }
};
