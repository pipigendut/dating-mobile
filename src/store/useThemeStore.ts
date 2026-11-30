import { create } from 'zustand';
import { storage } from '../lib/storage';

export type ThemeMode = 'light' | 'dark' | 'system';
const THEME_KEY = 'app_theme_mode';

interface ThemeState {
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => Promise<void>;
  initialize: () => Promise<void>;
}

export const useThemeStore = create<ThemeState>((set) => ({
  // Light until the user picks Dark or System in Settings (kept on the device).
  themeMode: 'light',
  setThemeMode: async (mode: ThemeMode) => {
    await storage.setItem(THEME_KEY, mode);
    set({ themeMode: mode });
  },
  initialize: async () => {
    try {
      const savedMode = await storage.getItem(THEME_KEY);
      if (savedMode) {
        set({ themeMode: savedMode as ThemeMode });
      }
    } catch (error) {
      console.error('Failed to load theme preference:', error);
    }
  },
}));
