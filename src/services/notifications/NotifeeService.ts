import notifee, {
  AndroidImportance,
  AndroidVisibility,
  EventType,
  AndroidStyle,
} from '@notifee/react-native';
import type { NotificationData, NotificationType } from './pushNotification';
import { useNotificationStore } from '../../store/useNotificationStore';

// ─── Channel IDs ─────────────────────────────────────────────────────────────
export const CHANNEL_ID = {
  MESSAGES: 'channel_messages',
  MATCHES:  'channel_matches',
  LIKES:    'channel_likes',
  CRUSHES:  'channel_crushes',
  ACCOUNT:  'channel_account',
  EVENTS:   'channel_events',
} as const;

// ─── Channel config per type ──────────────────────────────────────────────────
const CHANNEL_CONFIG: Record<
  typeof CHANNEL_ID[keyof typeof CHANNEL_ID],
  { name: string; importance: AndroidImportance; lightColor: string; vibration: boolean }
> = {
  [CHANNEL_ID.MESSAGES]: {
    name: 'Messages',
    importance: AndroidImportance.HIGH,
    lightColor: '#6C63FF',
    vibration: true,
  },
  [CHANNEL_ID.MATCHES]: {
    name: 'New Matches',
    importance: AndroidImportance.HIGH,
    lightColor: '#FF6584',
    vibration: true,
  },
  [CHANNEL_ID.LIKES]: {
    name: 'Likes',
    importance: AndroidImportance.DEFAULT,
    lightColor: '#FF9F43',
    vibration: false,
  },
  [CHANNEL_ID.CRUSHES]: {
    name: 'Crushes',
    importance: AndroidImportance.HIGH,
    lightColor: '#FF6B6B',
    vibration: true,
  },
  [CHANNEL_ID.EVENTS]: {
    name: 'Events',
    importance: AndroidImportance.HIGH,
    lightColor: '#7C3AED',
    vibration: true,
  },
  [CHANNEL_ID.ACCOUNT]: {
    name: 'Account',
    importance: AndroidImportance.HIGH,
    lightColor: '#2ECC71',
    vibration: true,
  },
};

// Map notification_type → channel id
function channelForType(type: NotificationType): typeof CHANNEL_ID[keyof typeof CHANNEL_ID] {
  switch (type) {
    case 'new_match':   return CHANNEL_ID.MATCHES;
    case 'new_like':    return CHANNEL_ID.LIKES;
    case 'new_crush':   return CHANNEL_ID.CRUSHES;
    case 'verification_result':
    case 'report_reviewed':
    case 'subscription_ending':
      return CHANNEL_ID.ACCOUNT;
    case 'event_invite':
    case 'event_matches':
    case 'event_comment':
    case 'event_results':
    case 'event_message':
    case 'event_request':
    case 'event_request_approved':
    case 'event_request_rejected':
      return CHANNEL_ID.EVENTS;
    case 'new_message':
    default:            return CHANNEL_ID.MESSAGES;
  }
}

// Map notification_type → emoji prefix for title (Android only, iOS ignores)
const EMOJI_PREFIX: Record<NotificationType, string> = {
  new_message: '💬',
  new_match:   '💘',
  new_like:    '❤️',
  new_crush:   '🔥',
  verification_result: '',
  report_reviewed: '',
  subscription_ending: '',
  event_invite: '🎉',
  event_matches: '💘',
  event_comment: '💬',
  event_results: '🏆',
  event_message: '💬',
  event_request: '🙋',
  // The title already carries its emoji (from the server).
  event_request_approved: '',
  event_request_rejected: '',
};

export class NotifeeService {
  /**
   * Create all notification channels. Call once on app startup.
   * Safe to call multiple times (Notifee skips existing channels).
   */
  static async createChannels(): Promise<void> {
    const channelIds = Object.values(CHANNEL_ID) as string[];
    for (const id of channelIds) {
      const cfg = CHANNEL_CONFIG[id as keyof typeof CHANNEL_CONFIG];
      await notifee.createChannel({
        id,
        name: cfg.name,
        importance: cfg.importance,
        visibility: AndroidVisibility.PUBLIC,
        lights: true,
        lightColor: cfg.lightColor,
        vibration: cfg.vibration,
        vibrationPattern: cfg.vibration ? [300, 500] : undefined,
        sound: 'default',
      });
    }
  }

  /**
   * Display a local notification via Notifee. Use this in foreground to
   * replace the suppressed FCM system tray notification.
   * Respects per-channel user preferences from useNotificationStore.
   */
  static async displayNotification(
    title: string,
    body: string,
    data: NotificationData,
  ): Promise<void> {
    const type = data.notification_type ?? 'new_message';

    // Check master + per-channel preference. Account notices (a verification
    // decision, a reviewed report, a subscription about to end) are not
    // marketing or social noise, so they always show.
    const { isTypeEnabled } = useNotificationStore.getState();
    // Event notices belong to the event's own space, not to the app's
    // social notification settings.
    const isAccountNotice =
      type === 'verification_result' ||
      type === 'report_reviewed' ||
      type === 'subscription_ending' ||
      type.startsWith('event_');
    if (!isAccountNotice && !isTypeEnabled(type)) return;

    const channelId = channelForType(type);
    const emoji = EMOJI_PREFIX[type] ?? '';

    // Android Messaging Style Support
    const isMessage = type === 'new_message' && !!data.conversation_id;
    const groupId = isMessage ? `conv_${data.conversation_id}` : undefined;

    if (isMessage && groupId) {
      // 1. Ensure a Group Summary exists for this conversation
      await notifee.displayNotification({
        id: groupId, // ID matches groupId to easily update/cancel together
        title: data.type === 'group' ? title : 'New Message',
        subtitle: 'Swipee Chat',
        android: {
          channelId,
          groupId: groupId,
          groupSummary: true,
          pressAction: { id: 'default' },
        },
      });
    }

    // 2. Display the actual notification
    await notifee.displayNotification({
      title: `${emoji} ${title}`,
      body,
      data: data as Record<string, string>,
      android: {
        channelId,
        pressAction: { id: 'default' },
        // Grouping
        ...(groupId ? { groupId, groupSummary: false } : {}),
        // Messaging Style
        style: isMessage ? {
          type: AndroidStyle.MESSAGING,
          person: {
            name: data.sender_name || title,
            // You could add icon: data.sender_photo_url if available
          },
          messages: [
            {
              text: body,
              timestamp: Date.now(),
            },
          ],
        } : undefined,
        // Badge
        badgeCount: type === 'new_match' || type === 'new_crush' ? 1 : undefined,
      },
      ios: {
        sound: 'default',
        badgeCount: type === 'new_match' || type === 'new_crush' ? 1 : undefined,
        threadId: groupId,
      },
    });
  }

  /**
   * Cancel all notifications for a specific conversation.
   * Call this when the user opens the chat detail screen.
   */
  static async cancelConversationNotifications(conversationId: string): Promise<void> {
    const groupId = `conv_${conversationId}`;
    const notifications = await notifee.getDisplayedNotifications();
    
    for (const notification of notifications) {
      if (notification.notification.android?.groupId === groupId) {
        await notifee.cancelNotification(notification.id);
      }
      // Also check iOS threadId if needed, though cancelNotification(id) covers it if stored
    }

    // Also cancel the summary notification
    await notifee.cancelNotification(groupId);
  }

  /**
   * Register a Notifee foreground event handler.
   */
  static setupForegroundEventHandler(
    onPress: (data: NotificationData) => void,
  ): () => void {
    return notifee.onForegroundEvent(({ type, detail }) => {
      if (type === EventType.PRESS) {
        const data = detail.notification?.data as NotificationData | undefined;
        if (data) {
          onPress(data);
        }
      }
    });
  }

  /**
   * Register the Notifee background event handler.
   */
  static registerBackgroundHandler(
    onPress: (data: NotificationData) => void,
  ): void {
    notifee.onBackgroundEvent(async ({ type, detail }) => {
      if (type === EventType.PRESS) {
        const data = detail.notification?.data as NotificationData | undefined;
        if (data) {
          onPress(data);
        }
      }
    });
  }
}
