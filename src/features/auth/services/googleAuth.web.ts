import type { GoogleAccount } from './googleAuth';

// Google Identity Services: Google's own "Sign in with Google" button gives
// the ID token the server verifies. On the web the button must be Google's
// (GoogleWebButton): browsers block sign-in popups a page opens by itself.
const CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID || '';

export const googleSignInAvailable = !!CLIENT_ID;

/** Loaded on demand by GoogleWebButton. */
export const initializeGoogleSignIn = () => {};

/** Google's button signs in on the web (GoogleWebButton); this is never called there. */
export const signInWithGoogle = async (_options?: { chooseAccount?: boolean }): Promise<GoogleAccount | null> => {
  throw new Error('On the web, Google sign-in starts from GoogleWebButton');
};

/** The next visit does not sign the user in again on its own. */
export const signOutWithGoogle = async (): Promise<void> => {
  window.google?.accounts.id.disableAutoSelect();
};

interface CredentialResponse {
  credential: string;
}

interface GoogleIdentity {
  accounts: {
    id: {
      initialize(config: {
        client_id: string;
        callback: (response: CredentialResponse) => void;
        auto_select?: boolean;
        itp_support?: boolean;
        use_fedcm_for_button?: boolean;
      }): void;
      renderButton(parent: HTMLElement, options: Record<string, string | number>): void;
      disableAutoSelect(): void;
    };
  };
}

declare global {
  interface Window {
    google?: GoogleIdentity;
  }
}

let loading: Promise<GoogleIdentity> | null = null;
let onCredential: ((response: CredentialResponse) => void) | null = null;

/** Loads Google Identity Services once, set up with the app's client ID. */
export function loadGoogleIdentity(): Promise<GoogleIdentity> {
  loading ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.onload = () => {
      const google = window.google!;
      google.accounts.id.initialize({
        client_id: CLIENT_ID,
        callback: (response) => onCredential?.(response),
        auto_select: false,
        itp_support: true,
        use_fedcm_for_button: true,
      });
      resolve(google);
    };
    script.onerror = () => {
      loading = null;
      reject(new Error('Google sign-in could not load'));
    };
    document.head.appendChild(script);
  });
  return loading;
}

/** Where the credential of the button the user pressed goes (one button acts at a time). */
export function onGoogleCredential(handler: ((account: GoogleAccount) => void) | null) {
  onCredential = handler && ((response) => handler(accountFromCredential(response.credential)));
}

/** The account in an ID token; the server verifies the token itself. */
export function accountFromCredential(credential: string): GoogleAccount {
  const part = credential.split('.')[1] ?? '';
  const json = decodeURIComponent(
    Array.from(atob(part.replace(/-/g, '+').replace(/_/g, '/')), (c) => '%' + c.charCodeAt(0).toString(16).padStart(2, '0')).join(''),
  );
  const claims = JSON.parse(json) as { email?: string; name?: string; picture?: string };
  return { idToken: credential, email: claims.email ?? '', name: claims.name ?? null, photo: claims.picture ?? null };
}
