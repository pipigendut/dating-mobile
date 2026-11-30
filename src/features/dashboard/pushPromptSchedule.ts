/**
 * When Discover's prompt to turn notifications on shows again after the user
 * closes it: later each time, so it reminds without nagging.
 */
const DAY_MS = 24 * 60 * 60 * 1000;

/** Days to wait after the 1st, 2nd, 3rd... close; the last repeats. */
export const SNOOZE_DAYS = [3, 7, 14, 30] as const;

export interface PushPromptState {
  /** When the prompt was last closed (ms since epoch). */
  dismissedAt: number;
  /** How many times it was closed. */
  dismissals: number;
}

/** Reads the saved state; anything unreadable counts as never closed. */
export function parsePushPromptState(raw: string | null): PushPromptState | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as Partial<PushPromptState>;
    if (typeof value.dismissedAt !== 'number' || typeof value.dismissals !== 'number') return null;
    return { dismissedAt: value.dismissedAt, dismissals: value.dismissals };
  } catch {
    return null;
  }
}

/** The wait after `dismissals` closes. */
export function snoozeMs(dismissals: number): number {
  const index = Math.min(Math.max(dismissals, 1), SNOOZE_DAYS.length) - 1;
  return SNOOZE_DAYS[index] * DAY_MS;
}

/** Whether the prompt shows now: never closed, or its wait is over. */
export function promptDue(state: PushPromptState | null, now: number): boolean {
  if (!state) return true;
  return now - state.dismissedAt >= snoozeMs(state.dismissals);
}

/** The state after one more close. */
export function dismissedNow(state: PushPromptState | null, now: number): PushPromptState {
  return { dismissedAt: now, dismissals: (state?.dismissals ?? 0) + 1 };
}
