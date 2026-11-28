import { AuthorizationStatus, getMessaging, getToken, hasPermission } from '@react-native-firebase/messaging';

/**
 * This device's push token, when the user already lets the app notify them.
 * It never asks for permission and never throws: a sign-in that sends it
 * gets push right away, and one that can't still works (the app sends the
 * token later, once the home screen is up).
 */
export async function currentPushToken(): Promise<string | undefined> {
  try {
    const messaging = getMessaging();
    const status = await hasPermission(messaging);
    if (status !== AuthorizationStatus.AUTHORIZED && status !== AuthorizationStatus.PROVISIONAL) {
      return undefined;
    }
    return (await getToken(messaging)) || undefined;
  } catch (err) {
    console.warn('[pushToken] no push token for sign-in:', err);
    return undefined;
  }
}
