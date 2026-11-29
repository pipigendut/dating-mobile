import { elsewhereHint, signInHint } from '../signInMethods';

describe('elsewhereHint', () => {
  it('sends an Apple account on Android to an iPhone or the browser', () => {
    expect(elsewhereHint(['apple'], 'android', 'swipee.example')).toBe(
      "Sign in with Apple isn't available on Android. Sign in on an iPhone, or in your browser at swipee.example.",
    );
  });

  it('points anywhere else to the app or the website', () => {
    expect(elsewhereHint(['google'], 'web', 'swipee.example')).toBe(
      "Sign in with Google isn't available here. Use the Swipee app or swipee.example.",
    );
  });
});

describe('signInHint', () => {
  it('lists the ways an account signs in', () => {
    expect(signInHint(['password', 'google'])).toBe('Sign in with email and password or Google.');
    expect(signInHint([])).toBe('Sign in to continue.');
  });
});
