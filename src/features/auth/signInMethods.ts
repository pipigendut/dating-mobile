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
