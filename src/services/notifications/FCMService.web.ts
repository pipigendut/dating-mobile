import type { PushPermission } from './FCMService';

// No push on the web yet: the browser never gets a push token, so nothing is sent to the server.
export const pushSupported = false;

export class FCMService {
  static async permissionStatus(): Promise<PushPermission> {
    return 'denied';
  }

  static async requestPermission(): Promise<boolean> {
    return false;
  }

  static async registerDevice(_fcmToken?: string): Promise<void> {}
}
