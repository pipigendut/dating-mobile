import { dismissedNow, parsePushPromptState, promptDue, snoozeMs } from '../pushPromptSchedule';

const DAY = 24 * 60 * 60 * 1000;
const now = Date.UTC(2026, 10, 30);

describe('the notification prompt schedule', () => {
  it('shows until it is first closed', () => {
    expect(promptDue(null, now)).toBe(true);
  });

  it('comes back later after each close: 3, 7, 14, then every 30 days', () => {
    expect([1, 2, 3, 4, 9].map((n) => snoozeMs(n) / DAY)).toEqual([3, 7, 14, 30, 30]);

    const once = dismissedNow(null, now);
    expect(promptDue(once, now + 3 * DAY - 1)).toBe(false);
    expect(promptDue(once, now + 3 * DAY)).toBe(true);

    const twice = dismissedNow(once, now + 3 * DAY);
    expect(twice.dismissals).toBe(2);
    expect(promptDue(twice, now + 9 * DAY)).toBe(false);
    expect(promptDue(twice, now + 10 * DAY)).toBe(true);
  });

  it('reads what it saved, and treats anything else as never closed', () => {
    const saved = dismissedNow(null, now);
    expect(parsePushPromptState(JSON.stringify(saved))).toEqual(saved);
    expect(parsePushPromptState(null)).toBeNull();
    expect(parsePushPromptState('1')).toBeNull();
    expect(parsePushPromptState('{not json')).toBeNull();
  });
});
