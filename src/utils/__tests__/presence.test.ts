import { presenceLabel, Presence } from '../presence';

const now = Date.parse('2026-11-27T12:00:00Z');
const at = (msAgo: number): Presence => ({
  userId: 'u1',
  online: false,
  lastActiveAt: new Date(now - msAgo).toISOString(),
});
const min = 60_000;
const hour = 60 * min;
const day = 24 * hour;

describe('presenceLabel', () => {
  it('says nothing without presence', () => {
    expect(presenceLabel(undefined, now)).toBeNull();
  });

  it('shows online people as active now, whatever their last activity', () => {
    expect(presenceLabel({ ...at(3 * day), online: true }, now)).toBe('Active now');
  });

  it.each([
    [10 * 1000, 'Active just now'],
    [5 * min, 'Active 5m ago'],
    [59 * min, 'Active 59m ago'],
    [hour, 'Active 1h ago'],
    [23 * hour, 'Active 23h ago'],
    [day + hour, 'Active yesterday'],
    [3 * day, 'Active 3d ago'],
  ])('%i ms ago reads "%s"', (ago, label) => {
    expect(presenceLabel(at(ago), now)).toBe(label);
  });

  it('says nothing about activity a week old or more', () => {
    expect(presenceLabel(at(7 * day), now)).toBeNull();
  });

  it('treats a clock slightly ahead of the device as just now', () => {
    expect(presenceLabel(at(-5000), now)).toBe('Active just now');
  });
});
