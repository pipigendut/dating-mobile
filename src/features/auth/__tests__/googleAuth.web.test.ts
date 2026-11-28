import { accountFromCredential } from '../services/googleAuth.web';

const base64url = (value: object) =>
  Buffer.from(JSON.stringify(value), 'utf8').toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

describe('accountFromCredential', () => {
  it('reads the account from the ID token and keeps the token for the server', () => {
    const token = `${base64url({ alg: 'RS256' })}.${base64url({
      email: 'rina@example.com',
      name: 'Rína Ayu 💗',
      picture: 'https://lh3.googleusercontent.com/a/x',
    })}.signature`;
    expect(accountFromCredential(token)).toEqual({
      idToken: token,
      email: 'rina@example.com',
      name: 'Rína Ayu 💗',
      photo: 'https://lh3.googleusercontent.com/a/x',
    });
  });

  it('leaves out what the token does not say', () => {
    const token = `h.${base64url({ email: 'a@b.c' })}.s`;
    expect(accountFromCredential(token)).toMatchObject({ name: null, photo: null });
  });
});
