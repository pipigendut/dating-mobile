import { useUserStore } from '../store/useUserStore';
import { setSentryUser } from './sentry';

/**
 * Keeps the error reports' user in step with the signed-in user. Kept apart
 * from sentry.ts, which the API client imports: the user store imports the
 * API client too.
 */
export function trackSentryUser() {
  setSentryUser(useUserStore.getState().userData?.id);
  useUserStore.subscribe((state, prev) => {
    if (state.userData?.id !== prev.userData?.id) setSentryUser(state.userData?.id);
  });
}
