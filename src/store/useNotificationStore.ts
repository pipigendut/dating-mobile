import { create } from 'zustand';
import { userService } from '../services/api/user';
import { useUserStore } from './useUserStore';

export interface NotificationSetting {
  id: string;
  type: string;
  title: string;
  description: string;
  is_enable: boolean;      // Global master setting
  is_user_enable: boolean; // Specific user preference
}

interface NotificationState {
  /** Whether this device receives push notifications (its OS permission and push token). */
  pushEnabled: boolean;
  /** Settings fetched from backend */
  settings: NotificationSetting[];
  isLoading: boolean;

  setPushEnabled: (enabled: boolean) => void;
  setSetting: (settingId: string, value: boolean) => Promise<void>;
  /** Turns on every kind of notification the server offers (Allow on Discover's prompt). */
  enableAllKinds: () => Promise<void>;
  /** Load settings from backend and sync with local stash if needed */
  initialize: () => Promise<void>;
  /** Helper to check if a specific type is enabled */
  isTypeEnabled: (type: string) => boolean;
}


export const useNotificationStore = create<NotificationState>((set, get) => ({
  pushEnabled: true,
  settings: [],
  isLoading: false,

  // Push is per device; which kinds of notifications the user wants (the
  // settings) is per user and stays as it is.
  setPushEnabled: (enabled) => set({ pushEnabled: enabled }),

  setSetting: async (settingId, value) => {
    // 1. Update local state for immediate UI feedback (update is_user_enable)
    const updated = get().settings.map(s =>
      s.id === settingId ? { ...s, is_user_enable: value } : s
    );
    set({ settings: updated });

    // 2. Sync to backend
    try {
      await userService.updateNotificationSetting(settingId, value);
    } catch (e) {
      console.error('[NotificationStore] Failed to sync setting to backend:', e);
    }
  },

  enableAllKinds: async () => {
    await get().initialize();
    const off = get().settings.filter((s) => s.is_enable && !s.is_user_enable);
    await Promise.all(off.map((s) => get().setSetting(s.id, true)));
  },

  initialize: async () => {
    const { isLoggedIn } = useUserStore.getState();
    if (!isLoggedIn) return;

    set({ isLoading: true });
    try {
      const response = await userService.getNotificationSettings();
      set({ settings: response });
    } catch (e) {
      console.error('[NotificationStore] Failed to load settings:', e);
    } finally {
      set({ isLoading: false });
    }
  },

  isTypeEnabled: (type: string) => {
    const { pushEnabled, settings } = get();
    if (!pushEnabled) return false;

    const setting = settings.find(s => s.type === type);
    // Logic: both global master AND user preference must be TRUE
    if (!setting) return true; // Default to true if not found in backend yet
    return setting.is_enable && setting.is_user_enable;
  },

}));



