import { sentAtText } from '../sentAt';

describe('sentAtText', () => {
  const now = new Date(2026, 11, 1, 15, 0);
  it('says today, yesterday, a day this year, or with the year', () => {
    expect(sentAtText(new Date(2026, 11, 1, 14, 5).toISOString(), now)).toBe('Today, 14:05');
    expect(sentAtText(new Date(2026, 10, 30, 9, 30).toISOString(), now)).toBe('Yesterday, 09:30');
    expect(sentAtText(new Date(2026, 10, 28, 21, 14).toISOString(), now)).toBe('28 Nov, 21:14');
    expect(sentAtText(new Date(2025, 10, 28, 21, 14).toISOString(), now)).toBe('28 Nov 2025, 21:14');
  });
});
