import type { AlertButton, AlertOptions } from 'react-native';
import { create } from 'zustand';

export type { AlertButton, AlertOptions };

export interface AlertRequest {
  id: number;
  title: string;
  message?: string;
  buttons: AlertButton[];
  /** Escape or a tap outside closes it (as the cancel button would). */
  cancelable: boolean;
  onDismiss?: () => void;
}

interface AlertQueue {
  queue: AlertRequest[];
  push: (alert: AlertRequest) => void;
  /** Closes the shown alert. */
  shift: () => void;
}

/** Alerts waiting to be shown, one at a time, by AlertHost. */
export const useAlertQueue = create<AlertQueue>((set) => ({
  queue: [],
  push: (alert) => set((s) => ({ queue: [...s.queue, alert] })),
  shift: () => set((s) => ({ queue: s.queue.slice(1) })),
}));

let nextId = 1;

/**
 * The browser has no dialog with buttons like the phones' (react-native-web's
 * Alert does nothing), so the app shows its own (AlertHost).
 */
export function showAlert(title: string, message?: string, buttons?: AlertButton[], options?: AlertOptions): void {
  const list = buttons?.length ? buttons : [{ text: 'OK' }];
  useAlertQueue.getState().push({
    id: nextId++,
    title,
    message,
    buttons: list,
    cancelable: options?.cancelable ?? list.some((b) => b.style === 'cancel'),
    onDismiss: options?.onDismiss,
  });
}
