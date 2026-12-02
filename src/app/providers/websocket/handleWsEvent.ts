/** What the app does with each event the chat WebSocket receives. */
import { QueryClient } from '@tanstack/react-query';
import { type ChatState, useChatStore } from '../../../store/useChatStore';
import { useToastStore } from '../../../store/useToastStore';
import { toMessage, WsErrorPayload, WsEvent } from '../../../services/ws/events';
import { codeOf } from '../../../lib/requestId';

/** What the handlers need from the provider's render. */
export interface WsEventContext {
  addMessage: ChatState['addMessage'];
  setTypingStatus: ChatState['setTypingStatus'];
  userId: string | undefined;
  queryClient: QueryClient;
}

export const dispatchWsEvent = (event: WsEvent, { addMessage, setTypingStatus, userId, queryClient }: WsEventContext) => {
  switch (event.type) {
    case 'RECEIVE_MESSAGE': {
      const conversation_id = event.conversation_id;
      addMessage(conversation_id, toMessage(event.payload), userId);
      // Not one of the app's chats: an event chat. Refresh the event's
      // chats and matches (their last message).
      const chat = useChatStore.getState();
      if (![...chat.conversations, ...chat.newMatches].some((c) => c.id === conversation_id)) {
        queryClient.invalidateQueries({ predicate: (q) => q.queryKey[0] === 'events' && (q.queryKey[3] === 'chats' || q.queryKey[3] === 'matches') });
      }
      break;
    }
    case 'TYPING_START':
      setTypingStatus(event.conversation_id, 'typing');
      break;
    case 'TYPING_STOP':
      setTypingStatus(event.conversation_id, 'idle');
      break;
    case 'CONVERSATION_BLOCK':
      // A block was made or lifted on either side: lock or unlock the chat
      // right away, even if it is open.
      applyBlockChange(event.payload.conversation_id, event.payload.is_blocked, event.payload.blocked_by_me);
      break;
    case 'PRESENCE': {
      // Someone we chat with came online, went offline, or changed whether
      // they show it. Someone no chat shows yet: fetch the chats for it.
      const chat = useChatStore.getState();
      if (!chat.applyPresence(event.payload)) chat.fetchConversations();
      break;
    }
    case 'ERROR':
      handleWsError(event.conversation_id, event.payload, queryClient);
      break;
  }
};

const applyBlockChange = (conversationId: string, isBlocked: boolean, blockedByMe: boolean) => {
  const chat = useChatStore.getState();
  const known = [...chat.conversations, ...chat.newMatches].some((c) => c.id === conversationId);
  if (known) {
    chat.setConversationBlock(conversationId, isBlocked, blockedByMe);
    // Unblocked: the other person's activity may show again.
    if (!isBlocked) chat.fetchConversations();
  } else {
    chat.fetchConversations();
  }
};

// The server refused something sent over the socket. Messages only appear
// once the server echoes them, so without this a refused one just vanishes.
const handleWsError = (conversationId: string | undefined, payload: WsErrorPayload, queryClient: QueryClient) => {
  if (payload.request !== 'SEND_MESSAGE') return;
  if (payload.reason === 'event_closed') {
    // The event ended (or the sender left it): its chats are read-only.
    useToastStore.getState().showToast('The event is over. This chat is read-only.', 'error');
    queryClient.invalidateQueries({ queryKey: ['events'] });
    return;
  }
  if (payload.reason === 'blocked' && conversationId) {
    const chat = useChatStore.getState();
    const conv = [...chat.conversations, ...chat.newMatches].find((c) => c.id === conversationId);
    chat.setConversationBlock(conversationId, true, !!conv?.blocked_by_me);
    useToastStore.getState().showToast("You can't send messages in this conversation.", 'error');
    return;
  }
  // A failure on the server's side carries its error code, to find it in the logs.
  const code = payload.uuid ? codeOf(payload.uuid, payload.code ?? 500) : undefined;
  const message = payload.message || 'Message could not be sent.';
  useToastStore.getState().showToast(code ? `${message} (error code ${code})` : message, 'error');
};
