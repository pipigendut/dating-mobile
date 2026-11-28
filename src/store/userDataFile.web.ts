const USER_DATA_KEY = 'user_data';

export const userDataFile = {
  read: async (): Promise<string | null> => window.localStorage.getItem(USER_DATA_KEY),
  write: async (json: string): Promise<void> => window.localStorage.setItem(USER_DATA_KEY, json),
  delete: async (): Promise<void> => window.localStorage.removeItem(USER_DATA_KEY),
};
