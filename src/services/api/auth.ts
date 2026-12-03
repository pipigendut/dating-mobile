import apiClient from '../../lib/api';
import { getDeviceId, getDeviceInfo } from '../../utils/device';
import { currentPushToken } from '../notifications/pushToken';
import type { OwnProfile } from '../../shared/types/entity';

/**
 * The device a sign-in or registration happens on, with its push token when
 * notifications are allowed, so push works from the first moment.
 */
async function signInDevice() {
  const [device, fcmToken] = await Promise.all([getDeviceInfo(), currentPushToken()]);
  return {
    device_id: device.deviceId,
    device_name: device.deviceName,
    device_model: device.deviceModel,
    os_version: device.osVersion,
    app_version: device.appVersion,
    ...(fcmToken ? { fcm_token: fcmToken } : {}),
  };
}

export interface AuthResponse {
  token: string;
  /** The phones'; the web app gets it as an httpOnly cookie. */
  refresh_token?: string;
  user: OwnProfile;
}

export interface LoginData {
  email: string;
  password: string;
}

/** A registration photo: media uploaded through the media flow. */
export interface PhotoRequest {
  media_id: string;
  is_main: boolean;
}

/** What onboarding collects, whichever way the user signs up. */
export interface RegistrationProfile {
  full_name: string;
  date_of_birth: string; // YYYY-MM-DD
  gender?: string;
  height_cm?: number;
  bio?: string;
  interested_in?: string;
  looking_for?: string;
  location_city?: string;
  location_country?: string;
  latitude?: number;
  longitude?: number;
  interests?: string[];
  languages?: string[];
  photos?: PhotoRequest[];
  /** False for people here for events only: hidden from Swipe. */
  show_in_swipe?: boolean;
}

export interface RegisterData extends RegistrationProfile {
  email: string;
  password: string;
  /** From verifyEmailCode: proves the email. */
  email_token: string;
}

export type EmailCodePurpose = 'sign_up' | 'password_reset';

export interface EmailCodeSent {
  expires_at: string;
  /** When another code can be asked. */
  resend_at: string;
}

/** How an account signs in. One email is one account. */
export type SignInMethod = 'password' | 'google' | 'apple';
export type SignInProvider = Exclude<SignInMethod, 'password'>;

/** Signed in, or a sign-up to finish after onboarding with signup_token. */
export type ProviderSignInResponse =
  | { status: 'signed_in'; token: string; refresh_token?: string; user: OwnProfile }
  | {
      status: 'sign_up';
      signup: { signup_token: string; expires_at: string; email: string; full_name: string; picture: string };
    };

export interface SignInMethods {
  email: string;
  has_password: boolean;
  linked: { provider: SignInProvider; email: string; linked_at: string }[];
  /** The providers the server accepts. */
  available: SignInProvider[];
}

/**
 * A single-use nonce for one Sign in with Apple request. It goes into the
 * request as is; Apple copies it into the identity token, and the server
 * accepts that token once.
 */
export interface AppleNonce {
  nonce: string;
  expires_at: string;
}

/** Why the server refused a sign-in or sign-up, when it is about the account's methods. */
export interface SignInMethodsRefusal {
  code: 'email_registered' | 'provider_not_linked' | 'password_not_set';
  methods: SignInMethod[];
}

/** The refusal in an API error, when there is one. */
export const signInMethodsRefusal = (error: any): SignInMethodsRefusal | null => {
  const errors = error?.response?.status === 409 ? error.response.data?.errors : undefined;
  return errors?.methods ? (errors as SignInMethodsRefusal) : null;
};

/** The server's code for a refused auth request (invalid_token, signup_expired, ...). */
export const authErrorCode = (error: any): string | undefined => error?.response?.data?.errors?.code;

/** The Cloudflare Turnstile token the server asks for on email lookups, sign-in and emailed codes. */
const turnstileHeaders = (token: string | undefined) => (token ? { headers: { 'X-Turnstile-Token': token } } : undefined);

export const authService = {
  /**
   * Check if email exists, with a Turnstile token (each works once).
   */
  checkEmail: async (email: string, turnstileToken: string | undefined): Promise<{ exists: boolean; methods: SignInMethod[] }> => {
    const response = await apiClient.post('/auth/check-email', { email }, turnstileHeaders(turnstileToken));
    return response.data;
  },

  /**
   * Login via Email, with a Turnstile token (each works once).
   */
  login: async (data: LoginData, turnstileToken: string | undefined): Promise<AuthResponse> => {
    const response = await apiClient.post('/auth/login', {
      ...data, device: await signInDevice()
    }, turnstileHeaders(turnstileToken));
    return response.data;
  },

  /**
   * Register via Email
   */
  register: async (data: RegisterData): Promise<AuthResponse> => {
    const response = await apiClient.post('/auth/register', {
      ...data, device: await signInDevice()
    });
    return response.data;
  },

  /**
   * Emails a 6-digit code. sign_up is refused (409 email_registered) for an
   * email that has an account; password_reset answers the same either way.
   * Needs a Turnstile token (each works once).
   */
  requestEmailCode: async (email: string, purpose: EmailCodePurpose, turnstileToken: string | undefined): Promise<EmailCodeSent> => {
    const response = await apiClient.post('/auth/email-codes', { email, purpose }, turnstileHeaders(turnstileToken));
    return response.data;
  },

  /** Trades a sign-up code for the token register needs. */
  verifyEmailCode: async (email: string, code: string): Promise<{ email_token: string; expires_at: string }> => {
    const response = await apiClient.post('/auth/email-codes/verify', { email, code });
    return response.data;
  },

  /** Sets a new password with a reset code; every device is signed out. */
  resetPassword: async (email: string, code: string, password: string): Promise<void> => {
    await apiClient.post('/auth/password-reset', { email, code, password });
  },

  /** The nonce of the next Sign in with Apple request (sign-in or connecting it in Settings). */
  appleNonce: async (): Promise<AppleNonce> => {
    const response = await apiClient.post('/auth/apple/nonce');
    return response.data;
  },

  /** Signs in with a Google or Apple ID token, or starts a sign-up. */
  providerSignIn: async (provider: SignInProvider, idToken: string): Promise<ProviderSignInResponse> => {
    const response = await apiClient.post(`/auth/${provider}`, { id_token: idToken, device: await signInDevice() });
    return response.data;
  },

  /** Finishes the sign-up providerSignIn started, at the end of onboarding. */
  providerRegister: async (provider: SignInProvider, signupToken: string, profile: RegistrationProfile): Promise<AuthResponse> => {
    const response = await apiClient.post(`/auth/${provider}/register`, {
      ...profile, signup_token: signupToken, device: await signInDevice(),
    });
    return response.data;
  },

  getSignInMethods: async (): Promise<SignInMethods> => {
    const response = await apiClient.get('/users/sign-in-methods');
    return response.data;
  },

  /** Connects a Google or Apple account so the user can also sign in with it. */
  linkSignInMethod: async (provider: SignInProvider, idToken: string): Promise<SignInMethods> => {
    const response = await apiClient.post(`/users/sign-in-methods/${provider}`, { id_token: idToken });
    return response.data;
  },

  unlinkSignInMethod: async (provider: SignInProvider): Promise<SignInMethods> => {
    const response = await apiClient.delete(`/users/sign-in-methods/${provider}`);
    return response.data;
  },

  /**
   * Logout
   */
  /** Signs out this device; the user's other devices stay signed in. */
  logout: async (): Promise<void> => {
    await apiClient.post('/auth/logout', { device_id: await getDeviceId() });
  },

  /** Signs out every device of the user, this one included. */
  logoutAll: async (): Promise<void> => {
    await apiClient.post('/auth/logout-all');
  },
};
