type Listener = () => void;
const listeners = new Set<Listener>();
/** Tells event screens a push about events arrived while the app is open. */
export const eventNotices = {
  emit: () => listeners.forEach((l) => l()),
  on: (l: Listener) => {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  },
};
