import { deviceApi } from '../api/device';
import type { PushPermission } from './FCMService';
import { webPushAvailable, webPushToken, webPushUnavailable, type PushUnavailable } from './webPush';

// Push through Firebase Cloud Messaging's web push; the service worker
// (public/sw.js) shows the notifications.
export const pushSupported = webPushAvailable;

/** Why this browser gets no push, or null when it does. */
export const pushUnavailable: PushUnavailable | null = webPushUnavailable();

/** Browsers only let a tap ask for permission, so the app never asks on its own. */
export const asksOnLaunch = false;

export class FCMService {
  static async permissionStatus(): Promise<PushPermission> {
    if (!pushSupported) return 'denied';
    if (Notification.permission === 'granted') return 'granted';
    return Notification.permission === 'default' ? 'not_determined' : 'denied';
  }

  static async requestPermission(): Promise<boolean> {
    if (!pushSupported) return false;
    return (await Notification.requestPermission()) === 'granted';
  }

  /** Sends this browser's push token to the server, so it gets notifications. */
  static async registerDevice(fcmToken?: string): Promise<void> {
    try {
      const token = fcmToken ?? (await webPushToken());
      if (token) await deviceApi.setPushToken(token);
    } catch (error) {
      console.error('[FCMService] Saving the push token failed:', error);
    }
  }
}
