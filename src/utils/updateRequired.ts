import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

/**
 * Set when the server turns this build away (426, errors.code
 * "update_required"): the app shows the Update Swipee screen, with the store
 * link the server sent, instead of everything else. It stays set until the
 * app is updated. Only the phone apps are turned away; the web app updates
 * itself (AppServiceWorker).
 */
type Handler = () => void;

class UpdateRequired {
  private url: string | null = null;
  private listeners: Handler[] = [];

  /** The store link to update from, or null while this build is served. */
  get = (): string | null => this.url;

  on = (handler: Handler) => {
    this.listeners.push(handler);
    return () => {
      this.listeners = this.listeners.filter((h) => h !== handler);
    };
  };

  /**
   * Takes note of an API error; true when it says this build must update.
   */
  noteError = (error: any): boolean => {
    const response = error?.response;
    if (Platform.OS === 'web' || response?.status !== 426) return false;
    const errors = response.data?.errors;
    if (errors?.code !== 'update_required') return false;
    if (this.url === null) {
      this.url = errors.update_url as string;
      this.listeners.forEach((h) => h());
    }
    return true;
  };
}

export const updateRequired = new UpdateRequired();

/** The store link while this build must update, else null. */
export const useUpdateRequired = (): string | null =>
  useSyncExternalStore(updateRequired.on, updateRequired.get);
