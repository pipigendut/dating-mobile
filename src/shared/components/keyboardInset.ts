/**
 * Shorter gaps are a browser's own bars showing or hiding, not a keyboard.
 */
export const MIN_KEYBOARD_PX = 80;

/**
 * How much of the bottom of the page a phone's keyboard covers: the layout
 * height less the visual viewport (what is still visible) and how far it is
 * scrolled down.
 */
export function keyboardInset(layoutHeight: number, visibleHeight: number, visibleTop: number): number {
  const covered = Math.round(layoutHeight - visibleHeight - visibleTop);
  return covered >= MIN_KEYBOARD_PX ? covered : 0;
}
