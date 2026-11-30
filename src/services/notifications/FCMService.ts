import {
  getMessaging,
  requestPermission,
  getToken,
  onTokenRefresh,
  onMessage,
  onNotificationOpenedApp,
  getInitialNotification,
  AuthorizationStatus,
  registerDeviceForRemoteMessages,
  hasPermission,
} from '@react-native-firebase/messaging';
import { Platform, PermissionsAndroid } from 'react-native';
import { deviceApi } from '../api/device';
import { NotifeeService } from './NotifeeService';
import { applyPush, openNotification, pushBody, pushTitle, type NotificationData } from './pushNotification';

const messagingInstance = getMessaging();

export const pushSupported = true;

/** Why push is not available here; the apps always have it. */
export const pushUnavailable: 'not_configured' | 'needs_home_screen' | 'browser' | null = null;

/** The app may ask for permission on its own (the web only asks from a tap). */
export const asksOnLaunch = true;

export type PushPermission = 'granted' | 'not_determined' | 'denied';

export class FCMService {
  /** Whether the user lets the app notify them; it never asks. */
  static async permissionStatus(): Promise<PushPermission> {
    const status = await hasPermission(messagingInstance);
    if (status === AuthorizationStatus.AUTHORIZED || status === AuthorizationStatus.PROVISIONAL) return 'granted';
    if (status === AuthorizationStatus.NOT_DETERMINED) return 'not_determined';
    return 'denied';
  }

  static async requestPermission(): Promise<boolean> {
    try {
      // ✅ Android 13+ — request POST_NOTIFICATIONS dulu sebelum FCM
      if (Platform.OS === 'android' && Platform.Version >= 33) {
        const result = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS
        );

        if (result !== PermissionsAndroid.RESULTS.GRANTED) {
          console.warn('[FCMService] POST_NOTIFICATIONS denied');
          return false;
        }
      }

      // iOS — register remote messages dulu
      if (Platform.OS === 'ios') {
        await registerDeviceForRemoteMessages(messagingInstance);
      }

      // iOS — request permission types
      const authStatus = await requestPermission(messagingInstance, {
        alert: true,
        badge: true,
        sound: true,
        announcement: true,
        criticalAlert: true,
      });

      const enabled =
        authStatus === AuthorizationStatus.AUTHORIZED ||
        authStatus === AuthorizationStatus.PROVISIONAL;

      return enabled;
    } catch (error) {
      console.error('[FCMService] Permission request failed:', error);
      return false;
    }
  }



  /** Sends this device's push token to the server, so it gets notifications. */
  static async registerDevice(fcmToken?: string) {
    try {
      const token = fcmToken || (await getToken(messagingInstance));
      await deviceApi.setPushToken(token);
    } catch (error) {
      console.error('[FCMService] Saving the push token failed:', error);
    }
  }

  /** The push token changed (Firebase rotates it now and then). */
  static async updateToken(token: string) {
    await this.registerDevice(token);
  }

  static onTokenRefresh(callback: (token: string) => void) {
    return onTokenRefresh(messagingInstance, callback);
  }

  /**
   * Setup foreground notification listener (app is open).
   * When a push arrives in the foreground, FCM suppresses the system tray —
   * we use Notifee to show a differentiated local notification in its place.
   * Returns an unsubscribe function — call it on component unmount.
   */
  static setupForegroundHandler(): () => void {
    const unsubscribe = onMessage(messagingInstance, async (remoteMessage) => {
      const data = remoteMessage.data as NotificationData | undefined;
      const notif = remoteMessage.notification;

      console.log('[FCMService] Foreground message received:', data?.notification_type);

      applyPush(data);

      if (data?.notification_type) {
        const title = notif?.title ?? pushTitle(data.notification_type);
        const body = notif?.body ?? pushBody(data.notification_type);
        await NotifeeService.displayNotification(title, body, data);
      }
    });

    return unsubscribe;
  }

  /**
   * Setup handler for when user taps a notification while app is in background.
   * Returns an unsubscribe function.
   */
  static setupBackgroundTapHandler(navigation: any): () => void {
    const unsubscribe = onNotificationOpenedApp(messagingInstance, (remoteMessage) => {
      const data = remoteMessage.data as NotificationData | undefined;
      console.log('[FCMService] Background tap:', data?.notification_type);
      if (data) {
        openNotification(data, navigation);
      }
    });

    return unsubscribe;
  }

  /**
   * Handle the case when the app was CLOSED (quit) and user taps a notification.
   * Must be called once on app mount.
   */
  static async handleQuitStateNotification(navigation: any): Promise<void> {
    const initialMessage = await getInitialNotification(messagingInstance);
    if (initialMessage?.data) {
      console.log('[FCMService] Quit-state tap:', initialMessage.data);
      openNotification(
        initialMessage.data as NotificationData,
        navigation,
      );
    }
  }
}
