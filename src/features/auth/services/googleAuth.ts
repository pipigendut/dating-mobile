import { GoogleSignin, statusCodes } from '@react-native-google-signin/google-signin';

/**
 * A Google account the user picked. The server reads who the user is from
 * idToken only (it verifies it); the rest prefills the screen.
 */
export interface GoogleAccount {
  idToken: string;
  email: string;
  name: string | null;
  photo: string | null;
}

const WEB_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID || '';

/** Whether the login screen offers Google sign-in (not yet on the web). */
export const googleSignInAvailable = true;

export const initializeGoogleSignIn = () => {
  try {
    GoogleSignin.configure({
      webClientId: WEB_CLIENT_ID,
      offlineAccess: true,
    });
  } catch (error) {
    console.error('Failed to initialize Native Google Sign-In:', error);
  }
};

/**
 * Asks the user for a Google account. chooseAccount forgets the last one first,
 * so connecting from Settings always shows the account picker. Resolves null
 * when the user cancels.
 */
export const signInWithGoogle = async ({ chooseAccount = false } = {}): Promise<GoogleAccount | null> => {
  try {
    await GoogleSignin.hasPlayServices();
    if (chooseAccount) {
      await GoogleSignin.signOut().catch(() => undefined);
    }
    const userInfo = await GoogleSignin.signIn();
    const user = userInfo.data?.user;
    if (!user) return null;
    const idToken = userInfo.data?.idToken;
    if (!idToken) {
      // Only issued when GoogleSignin is configured with the web client ID.
      throw new Error('Google did not return an ID token (EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID)');
    }
    return { idToken, email: user.email, name: user.name, photo: user.photo };
  } catch (error: any) {
    if (error.code === statusCodes.SIGN_IN_CANCELLED) {
      return null;
    }
    throw error;
  }
};

export const signOutWithGoogle = async (): Promise<void> => {
  try {
    GoogleSignin.configure({
      webClientId: WEB_CLIENT_ID,
      offlineAccess: true,
    });
    // Just try signing out; if not signed in or not configured properly it will throw
    await GoogleSignin.signOut();
  } catch {
    // Expected to throw if unconfigured or user hasn't signed in natively at all
    // console.log('Bypassing native Google Sign-out. (User not logged in via Google)');
  }
};
