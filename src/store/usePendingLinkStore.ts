import { create } from 'zustand';

import { AppLink } from '../lib/appLinks';

/**
 * A link the app was opened with that waits until the user can use the app
 * (signed in, onboarding done). Onboarding reads it too: someone signing up
 * from an event link is here for events.
 */
interface PendingLinkState {
  link: AppLink | null;
  setLink: (link: AppLink | null) => void;
}

export const usePendingLinkStore = create<PendingLinkState>((set) => ({
  link: null,
  setLink: (link) => set({ link }),
}));
