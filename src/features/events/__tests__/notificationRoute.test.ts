import { eventDestination } from '../notificationRoute';

describe('eventDestination', () => {
  const eventId = 'ev-1';

  it('opens the chat of a message over the event tabs', () => {
    expect(eventDestination({ notification_type: 'event_message', event_id: eventId, conversation_id: 'c-1' })).toEqual({
      eventId,
      screen: 'EventChat',
      params: { conversationId: 'c-1' },
      initial: false,
    });
  });

  it('opens Matches when they are revealed', () => {
    expect(eventDestination({ notification_type: 'event_matches', event_id: eventId })).toEqual({
      eventId,
      screen: 'EventHome',
      params: { screen: 'EventMatches' },
    });
  });

  it('opens the profile a comment is on', () => {
    expect(eventDestination({ notification_type: 'event_comment', event_id: eventId, entity_id: 'e-9' })).toEqual({
      eventId,
      screen: 'EventProfile',
      params: { entityId: 'e-9' },
      initial: false,
    });
  });

  it('opens Info for the results', () => {
    expect(eventDestination({ notification_type: 'event_results', event_id: eventId })).toEqual({
      eventId,
      screen: 'EventHome',
      params: { screen: 'EventInfo' },
    });
  });

  it('opens the Requests page for a new request to join, and the event for its answer', () => {
    expect(eventDestination({ notification_type: 'event_request', event_id: eventId })).toEqual({
      eventId,
      screen: 'ManageRequests',
      params: undefined,
      initial: false,
    });
    expect(eventDestination({ notification_type: 'event_request_approved', event_id: eventId })).toEqual({ eventId });
    expect(eventDestination({ notification_type: 'event_request_rejected', event_id: eventId })).toEqual({ eventId });
  });

  it('falls back to the event home when the target is missing or unknown', () => {
    expect(eventDestination({ notification_type: 'event_message', event_id: eventId })).toEqual({ eventId });
    expect(eventDestination({ notification_type: 'event_comment', event_id: eventId })).toEqual({ eventId });
    expect(eventDestination({ notification_type: 'event_invite', event_id: eventId })).toEqual({ eventId });
    expect(eventDestination({ event_id: eventId })).toEqual({ eventId });
  });
});
