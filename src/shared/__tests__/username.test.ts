import { formatChangeDate, isValidUsername, normalizeUsername, usernameErrorMessage, usernameInput } from '../username';

describe('usernames', () => {
  it('normalizes as the server does', () => {
    expect(normalizeUsername('  @Rina.Putri ')).toBe('rina.putri');
  });

  it('follows the server format', () => {
    for (const ok of ['rina', 'rina.putri', 'budi_95', 'abc', 'a'.repeat(20)]) {
      expect(isValidUsername(ok)).toBe(true);
    }
    for (const bad of ['', 'ri', 'a'.repeat(21), '_rina', '1rina', 'rina..p', 'rina.', 'Rina', 'rina putri']) {
      expect(isValidUsername(bad)).toBe(false);
    }
  });

  it('keeps only what can be typed into the field', () => {
    expect(usernameInput('Rina Putri!')).toBe('rinaputri');
    expect(usernameInput('a'.repeat(30))).toHaveLength(20);
  });

  it('explains a refused username', () => {
    expect(usernameErrorMessage('username_taken', 'raka')).toBe('@raka is taken. Try another.');
    expect(usernameErrorMessage('username_invalid', '_raka')).toBe('Start with a letter. Use 3–20 letters, numbers, _ or .');
    expect(usernameErrorMessage('username_too_soon', 'raka', '2026-12-30T10:00:00Z')).toBe(
      `You can change it again on ${formatChangeDate('2026-12-30T10:00:00Z')}.`
    );
    expect(usernameErrorMessage('something_else', 'raka')).toBeUndefined();
  });
});
