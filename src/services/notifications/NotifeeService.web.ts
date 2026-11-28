import type { NotificationData } from './pushNotification';

// No local notifications on the web, so there is nothing to show or cancel.
export class NotifeeService {
  static async cancelConversationNotifications(_conversationId: string): Promise<void> {}

  static registerBackgroundHandler(_onPress: (data: NotificationData) => void): void {}
}
