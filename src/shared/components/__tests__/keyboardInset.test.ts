import { keyboardInset } from '../keyboardInset';

describe('keyboardInset', () => {
  it('is what the keyboard covers', () => {
    // An 844 px tall page with a 336 px keyboard: 508 px still visible.
    expect(keyboardInset(844, 508, 0)).toBe(336);
  });

  it('counts the visible part scrolled down by the browser', () => {
    // iOS scrolls the page to show the focused field.
    expect(keyboardInset(844, 508, 100)).toBe(236);
  });

  it('is zero without a keyboard, or for a browser bar showing', () => {
    expect(keyboardInset(844, 844, 0)).toBe(0);
    expect(keyboardInset(844, 790, 0)).toBe(0);
  });
});
