/**
 * Usernames, by the server's rules (dating-backend internal/username): 3 to 20
 * lowercase letters, numbers, _ or ., starting with a letter, with no ".." and
 * no "." at the end. Organizers invite people by them, so no one types or
 * sees an email. Each user sees only their own.
 */

export const USERNAME_MAX = 20;

export const USERNAME_RULES = '3–20 letters, numbers, _ or . — starting with a letter.';

const FORMAT = /^[a-z][a-z0-9_.]{2,19}$/;

/** As stored and compared: trimmed, without a leading @, lowercase. */
export function normalizeUsername(input: string): string {
  return input.trim().replace(/^@/, '').toLowerCase();
}

/** Whether a normalized username follows the format. */
export function isValidUsername(name: string): boolean {
  return FORMAT.test(name) && !name.includes('..') && !name.endsWith('.');
}

/** What a user may type in a username field: the allowed characters, lowercase. */
export function usernameInput(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9_.]/g, '')
    .slice(0, USERNAME_MAX);
}

/** "30 Dec 2026": when the username can be changed again. */
export function formatChangeDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

/** The message for a username the server refused, by its errors.code. */
export function usernameErrorMessage(code: string | undefined, name: string, nextChangeAt?: string): string | undefined {
  switch (code) {
    case 'username_taken':
      return `@${name} is taken. Try another.`;
    case 'username_invalid':
      return 'Start with a letter. Use 3–20 letters, numbers, _ or .';
    case 'username_too_soon':
      return nextChangeAt ? `You can change it again on ${formatChangeDate(nextChangeAt)}.` : 'You changed it recently.';
    default:
      return undefined;
  }
}
