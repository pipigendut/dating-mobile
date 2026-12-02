import type { Message } from '../api/chat';
import type { MediaResponse } from '../api/media';
import type { PresenceEvent } from '../../store/useChatStore';

/**
 * Events the server sends over the chat WebSocket, as in the backend's
 * internal/websocket/message package.
 */

/** RECEIVE_MESSAGE's payload (MessagePayload): a REST message without its read state. */
export interface WsMessage {
  id: string;
  conversation_id: string;
  sender_id: string;
  /** Who sent it, so a group chat shows them at once. */
  sender_name?: string;
  sender_photo_url?: string;
  content: string;
  type: Message['type'];
  /** e.g. a GIF's size. */
  metadata: Message['metadata'];
  created_at: string;
  media?: MediaResponse;
}

/** ERROR's payload: a request sent over the socket was refused. */
export interface WsErrorPayload {
  message: string;
  code?: number;
  /** e.g. "blocked", "event_closed", "rate_limited". */
  reason?: string;
  /** The event that failed, e.g. SEND_MESSAGE. */
  request?: string;
  retry_after?: number;
  /** The failed request's uuid in the server's logs. */
  uuid?: string;
}

export type WsEvent =
  | { type: 'RECEIVE_MESSAGE'; conversation_id: string; payload: WsMessage }
  | { type: 'TYPING_START' | 'TYPING_STOP'; conversation_id: string; payload: { conversation_id: string; user_id: string } }
  | { type: 'MESSAGE_READ'; conversation_id: string; payload: { conversation_id: string; message_id: string; user_id: string } }
  | { type: 'CONVERSATION_BLOCK'; conversation_id?: string; payload: { conversation_id: string; is_blocked: boolean; blocked_by_me: boolean } }
  | { type: 'PRESENCE'; payload: PresenceEvent }
  | { type: 'ERROR'; conversation_id?: string; payload: WsErrorPayload };

/** A received message as the chat stores it: unread. */
export function toMessage(m: WsMessage): Message {
  return { ...m, is_read: false };
}
