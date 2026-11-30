import { getApps, initializeApp } from 'firebase/app';
import { getMessaging, getToken, isSupported } from 'firebase/messaging';

// The Firebase web app of the project (Firebase console > Project settings >
// Your apps) and its Web Push certificate (Cloud Messaging > Web Push
// certificates). Expo inlines EXPO_PUBLIC_* only when written out in full.
const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};
const vapidKey = process.env.EXPO_PUBLIC_FIREBASE_VAPID_KEY;

/** This build has web push set up (.env); without it the web app offers none. */
const configured = !!(
  firebaseConfig.apiKey &&
  firebaseConfig.projectId &&
  firebaseConfig.messagingSenderId &&
  firebaseConfig.appId &&
  vapidKey
);

const isIOS = () =>
  /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

const installed = () =>
  window.matchMedia?.('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;

/**
 * The browser can get push. On iPhone and iPad only the app added to the
 * Home Screen can, not Safari's tab.
 */
const browserCanPush = () =>
  typeof window !== 'undefined' &&
  'serviceWorker' in navigator &&
  'PushManager' in window &&
  'Notification' in window &&
  (!isIOS() || installed());

export const webPushAvailable = configured && browserCanPush();

/**
 * Why this browser gets no push: the build has no web push set up, an iPhone
 * only gets it in the app added to the Home Screen, or the browser has none.
 */
export type PushUnavailable = 'not_configured' | 'needs_home_screen' | 'browser';

export function webPushUnavailable(): PushUnavailable | null {
  if (!configured) return 'not_configured';
  if (typeof window === 'undefined') return 'browser';
  if (isIOS() && !installed()) return 'needs_home_screen';
  return browserCanPush() ? null : 'browser';
}

/**
 * This browser's push token, once the user allowed notifications. Undefined
 * when the app's service worker is not running (development builds have none).
 */
export async function webPushToken(): Promise<string | undefined> {
  if (!webPushAvailable || Notification.permission !== 'granted') return undefined;
  if (!(await navigator.serviceWorker.getRegistration('/')) || !(await isSupported())) return undefined;
  const serviceWorkerRegistration = await navigator.serviceWorker.ready;
  const app = getApps()[0] ?? initializeApp(firebaseConfig);
  return (await getToken(getMessaging(app), { vapidKey, serviceWorkerRegistration })) || undefined;
}
