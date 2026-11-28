import { create } from 'zustand';
import { session } from '../lib/session';
import { userDataFile } from './userDataFile';
import { UserData } from '../shared/types/user';
import { mapUserResponseToData } from '../utils/userMapper';
import { BASE_URL, API_VERSION, restoreSession } from '../lib/api';

interface UserState {
  userData: UserData;
  token: string | null;
  isLoggedIn: boolean;
  isRegistering: boolean;
  userStatus: string | null;
  setUserData: (data: Partial<UserData> | ((prev: UserData) => UserData)) => void;
  decrementConsumable: (itemType: 'boost' | 'crush', amount?: number) => void;
  /** A new session: refreshToken is what the server returned (none on the web, where it is a cookie). */
  setTokens: (token: string, refreshToken?: string) => Promise<void>;
  setIsLoggedIn: (isLoggedIn: boolean) => void;
  setIsRegistering: (isRegistering: boolean) => void;
  setUserStatus: (status: string | null) => void;
  resetUser: () => Promise<void>;
  initialize: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const initialUserData: UserData = {
  email: '',
  fullName: '',
};

export const useUserStore = create<UserState>((set, get) => ({
  userData: initialUserData,
  token: null,
  isLoggedIn: false,
  isRegistering: false,
  userStatus: null,
  setUserData: (update) => {
    const state = get();
    const nextUserData = typeof update === 'function' ? update(state.userData) : update;
    const newUserData = { ...state.userData, ...nextUserData };

    set({ userData: newUserData });

    // Background write
    userDataFile.write(JSON.stringify(newUserData)).catch((err: any) => {
      console.error('Failed to save user data to file system', err);
    });
  },
  decrementConsumable: (itemType, amount = 1) => {
    const { userData } = get();
    const updated = (userData.consumables || []).map((c) =>
      c.itemType === itemType ? { ...c, amount: Math.max(0, c.amount - amount) } : c
    );
    const newUserData = { ...userData, consumables: updated };
    set({ userData: newUserData });
    userDataFile.write(JSON.stringify(newUserData)).catch((err: any) => {
      console.error('Failed to save user data to file system', err);
    });
  },
  setTokens: async (token, refreshToken) => {
    await session.save(token, refreshToken);
    set({ token });
  },
  setIsLoggedIn: (isLoggedIn) => set({ isLoggedIn }),
  setIsRegistering: (isRegistering) => set({ isRegistering }),
  setUserStatus: (userStatus) => set({ userStatus }),
  resetUser: async () => {
    const { useGroupStore } = await import('./useGroupStore');
    useGroupStore.getState().resetGroup();

    await session.clear();
    try {
      await userDataFile.delete();
    } catch (e) {
      console.error('Failed to delete user data file', e);
    }
    set({ userData: initialUserData, token: null, isLoggedIn: false, isRegistering: false, userStatus: null });
  },
  initialize: async () => {
    try {
      const token = await restoreSession();

      let parsedUserData = initialUserData;
      try {
        const savedData = await userDataFile.read();
        if (savedData) parsedUserData = JSON.parse(savedData);
      } catch (e) {
        console.error('Failed to load user data from storage', e);
      }

      if (token) {
        set({ token, isLoggedIn: true, userData: parsedUserData, userStatus: parsedUserData.status || 'active' });
      } else {
        set({ userData: parsedUserData, isLoggedIn: false });
      }
    } catch (error) {
      console.error('Failed to initialize user store:', error);
    }
  },
  refreshUser: async () => {
    const { token, userData, setUserData } = get();
    if (!token || !userData.id) return;

    try {
      // We can't use apiClient here to avoid circular dependency, or we use a raw fetch
      // Actually, we can use a dynamic import or just fetch
      const response = await fetch(`${BASE_URL}/api/${API_VERSION}/users/profile/${userData.id}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      const json = await response.json();
      if (json && json.success && json.data) {
        setUserData(mapUserResponseToData(json.data));
        set({ userStatus: json.data.status });
      }
    } catch (error) {
      console.error('Failed to refresh user data:', error);
    }
  },
}));
