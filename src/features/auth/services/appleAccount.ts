/**
 * An Apple ID the user signed in with. The server reads who the user is from
 * idToken only (it verifies it); the rest prefills the screen.
 */
export interface AppleAccount {
  idToken: string;
  email: string;
  /** Apple gives the name to the app on the first sign-in only, never in the token. */
  name: string | null;
}

/**
 * Where the login screen offers Sign in with Apple. Apple has no sign-in of
 * its own on Android, and App Store Guideline 4.8 (offer Apple next to
 * Google) is about iOS only, so Android does not show it. The web shows it
 * once a Services ID is configured.
 */
export function appleSignInOffered(os: string, servicesId: string): boolean {
  if (os === 'ios') return true;
  if (os === 'web') return servicesId !== '';
  return false;
}

/** "Rina Ayu" from Apple's name parts; null when Apple sent none. */
export function joinName(...parts: (string | null | undefined)[]): string | null {
  const name = parts.map((p) => p?.trim()).filter(Boolean).join(' ');
  return name || null;
}

/** The email in an Apple identity token; the server verifies the token itself. */
export function emailFromIdToken(idToken: string): string {
  const part = idToken.split('.')[1] ?? '';
  const json = decodeURIComponent(
    Array.from(atob(part.replace(/-/g, '+').replace(/_/g, '/')), (c) => '%' + c.charCodeAt(0).toString(16).padStart(2, '0')).join(''),
  );
  const claims = JSON.parse(json) as { email?: string };
  return claims.email ?? '';
}

/** What Sign in with Apple JS resolves with. */
export interface AppleSignInResponse {
  authorization: { id_token: string; code: string; state?: string };
  /** Only on the user's first sign-in to the app. */
  user?: { email?: string; name?: { firstName?: string; lastName?: string } };
}

/** The account in Apple's answer on the web; the name comes only on the first sign-in. */
export function accountFromResponse(response: AppleSignInResponse): AppleAccount {
  const idToken = response.authorization.id_token;
  return {
    idToken,
    email: emailFromIdToken(idToken),
    name: joinName(response.user?.name?.firstName, response.user?.name?.lastName),
  };
}
