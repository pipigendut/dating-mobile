import { appleSignInOffered, emailFromIdToken, joinName } from '../services/appleAccount';
import { accountFromResponse } from '../services/appleAuth.web';

const base64url = (value: object) =>
  Buffer.from(JSON.stringify(value), 'utf8').toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

const token = (claims: object) => `${base64url({ alg: 'RS256', kid: 'k' })}.${base64url(claims)}.signature`;

describe('appleSignInOffered', () => {
  it('offers Apple on iOS', () => {
    expect(appleSignInOffered('ios', '')).toBe(true);
  });

  it('never offers Apple on Android', () => {
    expect(appleSignInOffered('android', 'com.swipee.web')).toBe(false);
  });

  it('offers Apple on the web once a Services ID is configured', () => {
    expect(appleSignInOffered('web', 'com.swipee.web')).toBe(true);
    expect(appleSignInOffered('web', '')).toBe(false);
  });
});

describe('joinName', () => {
  it('joins the parts Apple sent', () => {
    expect(joinName('Rína', ' Ayu ')).toBe('Rína Ayu');
    expect(joinName('Rína', null)).toBe('Rína');
  });

  it('is null when Apple sent no name (every sign-in after the first)', () => {
    expect(joinName(null, undefined)).toBeNull();
    expect(joinName('', ' ')).toBeNull();
  });
});

describe('emailFromIdToken', () => {
  it('reads the email, a relay address too', () => {
    expect(emailFromIdToken(token({ email: 'x1y2@privaterelay.appleid.com' }))).toBe('x1y2@privaterelay.appleid.com');
  });

  it('is empty when the token has none', () => {
    expect(emailFromIdToken(token({ sub: '001' }))).toBe('');
  });
});

describe('accountFromResponse (web)', () => {
  it('keeps the token for the server and takes the name of the first sign-in', () => {
    const idToken = token({ email: 'rina@example.com' });
    expect(
      accountFromResponse({
        authorization: { id_token: idToken, code: 'c' },
        user: { email: 'rina@example.com', name: { firstName: 'Rína', lastName: 'Ayu 💗' } },
      }),
    ).toEqual({ idToken, email: 'rina@example.com', name: 'Rína Ayu 💗' });
  });

  it('has no name on later sign-ins', () => {
    const idToken = token({ email: 'rina@example.com' });
    expect(accountFromResponse({ authorization: { id_token: idToken, code: 'c' } })).toEqual({ idToken, email: 'rina@example.com', name: null });
  });
});
