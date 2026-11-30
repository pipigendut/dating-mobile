/** Kept apart from FCMService (which needs Firebase) so it can be tested alone. */
export interface EventNotificationData {
  notification_type?: string;
  event_id?: string;
  conversation_id?: string;
  entity_id?: string;
}

/**
 * Where an event notification leads inside event mode: a match or message
 * to its chat, a comment to the profile it is on, the results to Info, a new
 * request to join (for organizers) to Manage. The screen opens over the
 * event's tabs (initial: false), so Back stays in the event. An approved or
 * rejected request opens the event itself.
 */
export function eventDestination(data: EventNotificationData): Record<string, unknown> {
  const eventId = data.event_id;
  const into = (screen: string, params?: Record<string, unknown>) => ({ eventId, screen, params, initial: false });
  switch (data.notification_type) {
    case 'event_match':
    case 'event_message':
      return data.conversation_id ? into('EventChat', { conversationId: data.conversation_id }) : { eventId };
    case 'event_comment':
      return data.entity_id ? into('EventProfile', { entityId: data.entity_id }) : { eventId };
    case 'event_results':
      return { eventId, screen: 'EventHome', params: { screen: 'EventInfo' } };
    case 'event_request':
      return { eventId, screen: 'EventHome', params: { screen: 'EventManage' } };
    default:
      return { eventId };
  }
}
