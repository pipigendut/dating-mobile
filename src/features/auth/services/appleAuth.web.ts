import { appleSignInOffered, emailFromIdToken, joinName, type AppleAccount } from './appleAccount';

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

interface AppleSignInResponse {
  authorization: { id_token: string; code: string; state?: string };
  /** Only on the user's first sign-in to the app. */
  user?: { email?: string; name?: { firstName?: string; lastName?: string } };
}

interface AppleIdentity {
  auth: {
    init(config: { clientId: string; scope: string; redirectURI: string; usePopup: boolean }): void;
    signIn(): Promise<AppleSignInResponse>;
  };
}

declare global {
  interface Window {
    AppleID?: AppleIdentity;
  }
}

let loading: Promise<AppleIdentity> | null = null;

/** Loads Sign in with Apple JS once, set up with the app's Services ID. */
export function loadAppleId(): Promise<AppleIdentity> {
  loading ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js';
    script.async = true;
    script.onload = () => {
      const appleId = window.AppleID!;
      appleId.auth.init({ clientId: SERVICES_ID, scope: 'name email', redirectURI: WEB_URL, usePopup: true });
      resolve(appleId);
    };
    script.onerror = () => {
      loading = null;
      reject(new Error('Sign in with Apple could not load. Check your connection.'));
    };
    document.head.appendChild(script);
  });
  return loading;
}

/** The account in Apple's answer; the name comes only on the first sign-in. */
export function accountFromResponse(response: AppleSignInResponse): AppleAccount {
  const idToken = response.authorization.id_token;
  return {
    idToken,
    email: emailFromIdToken(idToken),
    name: joinName(response.user?.name?.firstName, response.user?.name?.lastName),
  };
}

/**
 * Opens Apple's popup. Call it straight from the click (AppleSignInButton
 * waits for loadAppleId): browsers block popups a page opens later. Resolves
 * null when the user closes the popup.
 */
export const signInWithApple = async (): Promise<AppleAccount | null> => {
  const appleId = window.AppleID;
  if (!appleId) throw new Error('Sign in with Apple is still loading. Try again.');
  try {
    return accountFromResponse(await appleId.auth.signIn());
  } catch (error: any) {
    if (error?.error === 'popup_closed_by_user' || error?.error === 'user_cancelled_authorize') return null;
    // Apple rejects with { error: code }.
    throw error instanceof Error ? error : new Error(`Sign in with Apple failed (${error?.error})`);
  }
};
