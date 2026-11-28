import * as Device from 'expo-device';
import * as Application from 'expo-application';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import uuid from 'react-native-uuid';

const DEVICE_ID_KEY = 'device_id_tracking';

export interface DeviceInfo {
  deviceId: string;
  deviceName: string;
  deviceModel: string;
  osVersion: string;
  appVersion: string;
}

let cachedId: string | null = null;

/**
 * The app's id for this install, the same for every request and sign-in: the
 * server keeps one device per install, and a refresh token only works for the
 * device it was issued to. It is the system's id for the app where there is
 * one (iOS vendor id, Android id), kept once read.
 */
export async function getDeviceId(): Promise<string> {
  if (cachedId) return cachedId;
  let id = await SecureStore.getItemAsync(DEVICE_ID_KEY);
  if (!id) {
    if (Platform.OS === 'ios') id = await Application.getIosIdForVendorAsync();
    else if (Platform.OS === 'android') id = Application.getAndroidId();
    if (!id) id = uuid.v4().toString();
    await SecureStore.setItemAsync(DEVICE_ID_KEY, id);
  }
  cachedId = id;
  return id;
}

export const appVersion = (): string => Application.nativeApplicationVersion ?? 'unknown';

/** What every request says about the app; the server keeps it per device. */
export async function clientHeaders(): Promise<Record<string, string>> {
  return {
    'X-Client-Platform': Platform.OS,
    'X-App-Version': appVersion(),
    'X-Device-ID': await getDeviceId(),
  };
}

export const getDeviceInfo = async (): Promise<DeviceInfo> => ({
  deviceId: await getDeviceId(),
  deviceName: Device.deviceName || 'Unknown Device',
  deviceModel: Device.modelName || 'Unknown Model',
  osVersion: `${Device.osName} ${Device.osVersion}`,
  appVersion: appVersion(),
});
