import { applyPush, openNotification } from '../pushNotification';
import { eventNotices } from '../eventNotices';
import { useUserStore } from '../../../store/useUserStore';

jest.mock('../../../store/useUserStore', () => {
  const setUserData = jest.fn();
  return { useUserStore: { getState: () => ({ setUserData }) } };
});

describe('openNotification', () => {
  const navigate = jest.fn();
  const navigation = { navigate };
  beforeEach(() => navigate.mockClear());

  it('opens the chat of a message, or the chats without one', () => {
    openNotification({ notification_type: 'new_message', conversation_id: 'c1', sender_name: 'Rina' }, navigation);
    expect(navigate).toHaveBeenCalledWith('ChatDetail', { conversationId: 'c1', participantName: 'Rina', type: 'individual' });
    openNotification({ notification_type: 'new_message' }, navigation);
    expect(navigate).toHaveBeenLastCalledWith('Main', { screen: 'Chats' });
  });

  it('opens likes, verification, the subscription and events', () => {
    openNotification({ notification_type: 'new_crush' }, navigation);
    expect(navigate).toHaveBeenLastCalledWith('Main', { screen: 'Likes' });
    openNotification({ notification_type: 'verification_result' }, navigation);
    expect(navigate).toHaveBeenLastCalledWith('FaceVerification');
    openNotification({ notification_type: 'subscription_ending' }, navigation);
    expect(navigate).toHaveBeenLastCalledWith('Subscription');
    openNotification({ notification_type: 'event_results' }, navigation);
    expect(navigate).toHaveBeenLastCalledWith('Events');
    openNotification({ notification_type: 'event_message', event_id: 'e1', conversation_id: 'c2' }, navigation);
    expect(navigate).toHaveBeenLastCalledWith('EventMode', expect.objectContaining({ eventId: 'e1' }));
  });

  it('does nothing without a type', () => {
    openNotification({}, navigation);
    expect(navigate).not.toHaveBeenCalled();
  });
});

describe('applyPush', () => {
  it('refreshes the event badge and the verified state', () => {
    const listener = jest.fn();
    const off = eventNotices.on(listener);
    applyPush({ notification_type: 'event_invite' });
    expect(listener).toHaveBeenCalledTimes(1);
    off();

    applyPush({ notification_type: 'verification_result', status: 'approved' });
    expect(useUserStore.getState().setUserData).toHaveBeenCalledWith({ verifiedAt: expect.any(String) });
  });
});
