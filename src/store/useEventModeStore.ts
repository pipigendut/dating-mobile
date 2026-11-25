import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';

const POSITION_KEY = 'event_button_position';

export interface ButtonPosition {
  /** Which edge the button rests on. */
  side: 'left' | 'right';
  /** Distance from the top, as a fraction of the usable height (0..1). */
  y: number;
}

interface EventModeState {
  /** The event being shown in event mode, if any. */
  activeEventId: string | null;
  position: ButtonPosition;
  enter: (eventId: string) => void;
  exit: () => void;
  setPosition: (p: ButtonPosition) => void;
  initialize: () => Promise<void>;
}

/** Event mode, and where the floating Events button rests (remembered). */
export const useEventModeStore = create<EventModeState>((set) => ({
  activeEventId: null,
  position: { side: 'right', y: 0.7 },
  enter: (eventId) => set({ activeEventId: eventId }),
  exit: () => set({ activeEventId: null }),
  setPosition: (position) => {
    set({ position });
    SecureStore.setItemAsync(POSITION_KEY, JSON.stringify(position)).catch(() => undefined);
  },
  initialize: async () => {
    try {
      const saved = await SecureStore.getItemAsync(POSITION_KEY);
      if (saved) {
        const p = JSON.parse(saved) as ButtonPosition;
        if ((p.side === 'left' || p.side === 'right') && p.y >= 0 && p.y <= 1) set({ position: p });
      }
    } catch {
      // keep the default
    }
  },
}));
