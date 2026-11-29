import type { SignInMethod } from '../../services/api/auth';

export const methodLabel: Record<SignInMethod, string> = {
  password: 'email and password',
  google: 'Google',
  apple: 'Apple',
};

/** "Sign in with Google." / "Sign in with email and password or Google." */
export function signInHint(methods: SignInMethod[]): string {
  if (methods.length === 0) return 'Sign in to continue.';
  return `Sign in with ${methods.map((m) => methodLabel[m]).join(' or ')}.`;
}

/**
 * What to tell someone whose account signs in only in ways this device can't
 * offer: an Apple-only account on Android (Apple has no sign-in there).
 */
export function elsewhereHint(methods: SignInMethod[], os: string, webHost: string): string {
  const ways = methods.map((m) => methodLabel[m]).join(' or ');
  if (os === 'android' && methods.includes('apple')) {
    return `Sign in with ${ways} isn't available on Android. Sign in on an iPhone, or in your browser at ${webHost}.`;
  }
  return `Sign in with ${ways} isn't available here. Use the Swipee app or ${webHost}.`;
}
