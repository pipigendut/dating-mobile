import { toMessage, type WsMessage } from '../events';

describe('toMessage', () => {
  it('keeps the sender and the metadata of a live message, unread', () => {
    const live: WsMessage = {
      id: 'm1',
      conversation_id: 'c1',
      sender_id: 'u1',
      sender_name: 'Rina',
      sender_photo_url: 'https://cdn.test/rina.jpg',
      content: 'https://media.klipy.com/x.gif',
      type: 'gif',
      metadata: { gif_provider: 'klipy', image_width: 320, image_height: 180 },
      created_at: '2026-11-29T10:00:00Z',
    };
    expect(toMessage(live)).toEqual({ ...live, is_read: false });
  });
});
