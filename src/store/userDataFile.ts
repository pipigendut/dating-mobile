import * as FileSystem from 'expo-file-system/legacy';

// A file rather than the secure store: the profile is too big for SecureStore's values.
const USER_DATA_PATH = `${FileSystem.documentDirectory}user_data.json`;

export const userDataFile = {
  read: async (): Promise<string | null> => {
    const info = await FileSystem.getInfoAsync(USER_DATA_PATH);
    return info.exists ? FileSystem.readAsStringAsync(USER_DATA_PATH) : null;
  },
  write: (json: string): Promise<void> => FileSystem.writeAsStringAsync(USER_DATA_PATH, json),
  delete: (): Promise<void> => FileSystem.deleteAsync(USER_DATA_PATH, { idempotent: true }),
};
