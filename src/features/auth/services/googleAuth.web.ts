import type { GoogleUser } from './googleAuth';

// Google sign-in on the web needs its own OAuth flow; until then the login
// screen hides the button and these are never reached.
export const googleSignInAvailable = false;

export const initializeGoogleSignIn = () => {};

export const signInWithGoogle = async (): Promise<GoogleUser | null> => null;

export const signOutWithGoogle = async (): Promise<void> => {};
