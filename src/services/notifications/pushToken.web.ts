import { webPushToken } from './webPush';

/**
 * This browser's push token, when the user already lets the app notify them.
 * It never asks and never throws, like the phone's.
 */
export async function currentPushToken(): Promise<string | undefined> {
  try {
    return await webPushToken();
  } catch (err) {
    console.warn('[pushToken] no push token for sign-in:', err);
    return undefined;
  }
}
