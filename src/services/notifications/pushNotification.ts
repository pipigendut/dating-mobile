import { useUserStore } from '../../store/useUserStore';
import { eventDestination } from '../../features/events/notificationRoute';
import { eventNotices } from './eventNotices';

export type NotificationType =
  | 'new_match'
  | 'new_message'
  | 'new_like'
  | 'new_crush'
  // An admin approved or rejected the user's face verification.
  | 'verification_result'
  // A moderator reviewed a report the user made (the outcome is not shared).
  | 'report_reviewed'
  // Events: an invitation, a match, a comment, the results, a chat message;
  // a request to join (to organizers), and its answer (to the requester).
  | 'event_invite'
  | 'event_matches'
  | 'event_comment'
  | 'event_results'
  | 'event_message'
  | 'event_request'
  | 'event_request_approved'
  | 'event_request_rejected'
  // A subscription that does not renew ends in a few days.
  | 'subscription_ending';

export interface NotificationData {
  notification_type?: NotificationType;
  match_id?: string;
  conversation_id?: string;
  sender_id?: string;
  sender_name?: string;
  type?: string;
  // event_* only
  event_id?: string;
  invite_id?: string;
  /** event_comment: whose profile the comment is on. */
  entity_id?: string;
  // verification_result only
  request_id?: string;
  status?: 'approved' | 'rejected';
}

/** Opens the screen a notification is about. */
export function openNotification(data: NotificationData, navigation: any) {
  if (!data?.notification_type || !navigation) return;
  switch (data.notification_type) {
    case 'new_message':
      if (data.conversation_id) {
        // If we have conversation_id, go to ChatDetail
        navigation.navigate('ChatDetail', {
          conversationId: data.conversation_id,
          participantName: data.sender_name || 'Chat',
          type: data.type || 'individual',
        });
      } else {
        navigation.navigate('Main', { screen: 'Chats' });
      }
      break;

    case 'new_match':
      navigation.navigate('Main', { screen: 'Chats' });
      break;

    case 'new_like':
    case 'new_crush':
      navigation.navigate('Main', { screen: 'Likes' });
      break;

    case 'verification_result':
      // The screen loads the latest request and shows the outcome (and the
      // reviewer's reason when it was rejected).
      navigation.navigate('FaceVerification');
      break;

    case 'event_invite':
      navigation.navigate('Events');
      break;

    case 'subscription_ending':
      navigation.navigate('Subscription');
      break;

    case 'event_matches':
    case 'event_comment':
    case 'event_results':
    case 'event_message':
    case 'event_request':
    case 'event_request_approved':
    case 'event_request_rejected':
      if (data.event_id) {
        navigation.navigate('EventMode', eventDestination(data));
      } else {
        navigation.navigate('Events');
      }
      break;

    default:
      break;
  }
}

/**
 * What a push changes in the open app right away: the event badge, and the
 * user's verified state once an admin approved their selfie.
 */
export function applyPush(data: NotificationData | undefined) {
  if (data?.notification_type?.startsWith('event_')) {
    eventNotices.emit();
  }
  if (data?.notification_type === 'verification_result' && data.status === 'approved') {
    useUserStore.getState().setUserData({ verifiedAt: new Date().toISOString() });
  }
}

// The title and body of a push that came without them.
export function pushTitle(type: NotificationType): string {
  switch (type) {
    case 'new_match': return "It's a Match!";
    case 'new_like': return 'Someone liked you!';
    case 'new_crush': return 'You got a Crush!';
    case 'verification_result': return 'Verification update';
    case 'report_reviewed': return 'We reviewed your report';
    case 'event_invite': return "You're invited to an event";
    case 'event_matches': return 'Your matches are in';
    case 'event_comment': return 'New comment';
    case 'event_results': return 'The ranking is out';
    case 'event_message': return 'New message';
    case 'event_request': return 'New request to join';
    case 'event_request_approved': return "You're in 🎉";
    case 'event_request_rejected': return 'Request not approved';
    case 'new_message':
    default: return 'New Message';
  }
}

export function pushBody(type: NotificationType): string {
  switch (type) {
    case 'new_match': return 'You have a new match! Start the conversation.';
    case 'new_like': return 'Someone liked your profile. Go check them out!';
    case 'new_crush': return 'Someone sent you a Crush! They really like you.';
    case 'verification_result': return 'Your face verification was reviewed. Tap to see the result.';
    case 'report_reviewed': return 'Thanks for helping keep Swipee safe.';
    case 'event_invite': return 'Open Swipee to see the event.';
    case 'event_matches':
    case 'event_comment':
    case 'event_results':
    case 'event_message':
    case 'event_request':
    case 'event_request_approved':
    case 'event_request_rejected':
      return 'Open the event to see it.';
    case 'new_message':
    default: return 'You have a new message.';
  }
}

