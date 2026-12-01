import { startsLabel } from '../format';

describe('startsLabel', () => {
  const now = new Date(2026, 6, 5, 10, 0); // Sat 5 Jul 2026, 10:00
  const at = (days: number, h = 19, m = 0) => new Date(2026, 6, 5 + days, h, m).toISOString();

  it('says when a coming event starts, closest first in words', () => {
    expect(startsLabel('published', at(0), now)).toBe('Today 19:00');
    expect(startsLabel('published', at(1, 6), now)).toBe('Tomorrow 06:00');
    expect(startsLabel('published', at(5), now)).toBe('In 5 days');
    expect(startsLabel('published', at(7), now)).toBe('In a week');
    expect(startsLabel('published', at(21), now)).toBe('In 3 weeks');
    expect(startsLabel('published', at(90), now)).toBe('In 3 months');
  });

  it('a start time already passed today still reads Today', () => {
    expect(startsLabel('published', at(0, 8), now)).toBe('Today 08:00');
  });

  it('uses the status for the rest', () => {
    expect(startsLabel('ongoing', at(0), now)).toBe('Happening now');
    expect(startsLabel('ended', at(-3), now)).toBe('Ended');
    expect(startsLabel('cancelled', at(2), now)).toBe('Cancelled');
  });
});
