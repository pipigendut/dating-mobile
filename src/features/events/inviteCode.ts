/**
 * Event invite codes, as the server makes them (package invitecode): 8
 * characters from an alphabet without look-alikes (no 0/O, 1/I/L), shown as
 * XXXX-XXXX.
 */
export const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const CODE_LENGTH = 8;

/**
 * What the code field shows as someone types or pastes: capitals, only the
 * code's characters, and the dash after the fourth.
 */
export function codeInput(text: string): string {
  const chars = [...text.toUpperCase()].filter((c) => CODE_ALPHABET.includes(c)).slice(0, CODE_LENGTH).join('');
  return chars.length > 4 ? `${chars.slice(0, 4)}-${chars.slice(4)}` : chars;
}
