import { GoogleSignin, statusCodes } from '@react-native-google-signin/google-signin';

// Types for Google User
export interface GoogleUser {
  id: string;
  name: string | null;
  email: string;
  photo: string | null;
  givenName: string | null;
  familyName: string | null;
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

export const signInWithGoogle = async (): Promise<GoogleUser | null> => {
  try {
    await GoogleSignin.hasPlayServices();
    const userInfo = await GoogleSignin.signIn();

    const user = userInfo.data?.user;
    if (user) {
      return {
        id: user.id,
        name: user.name,
        email: user.email,
        photo: user.photo,
        givenName: user.givenName,
        familyName: user.familyName,
      };
    }
    return null;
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
