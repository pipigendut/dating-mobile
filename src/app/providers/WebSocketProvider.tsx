import React, { createContext, useContext, useEffect, useRef, useCallback, ReactNode, useState } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { useChatStore } from '../../store/useChatStore';
import { useUserStore } from '../../store/useUserStore';
import { useToastStore } from '../../store/useToastStore';
import { getValidAccessToken } from '../../lib/api';
import { wsEvents } from '../../utils/wsEvents';
import { useUpdateRequired } from '../../utils/updateRequired';
import { clientHeaders } from '../../utils/device';
import { WsEvent } from '../../services/ws/events';
import { dispatchWsEvent } from './websocket/handleWsEvent';
import { openSocket } from './websocket/socket';

interface WebSocketContextType {
  /** False when the socket is down: nothing was sent (a reconnect starts). */
  sendMessage: (conversationId: string, content: string, type?: 'text' | 'image' | 'gif', metadata?: any, mediaId?: string) => boolean;
  sendTyping: (conversationId: string, status: 'typing' | 'idle') => void;
  sendReadReceipt: (conversationId: string, messageId: string) => void;
  isConnected: boolean;
}

const WebSocketContext = createContext<WebSocketContextType | null>(null);

export const useWebSocket = () => {
  const context = useContext(WebSocketContext);
  if (!context) {
    throw new Error('useWebSocket must be used within a WebSocketProvider');
  }
  return context;
};

const BASE_RECONNECT_DELAY = 5000;
const MAX_RECONNECT_DELAY = 30000;

export const WebSocketProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const ws = useRef<WebSocket | null>(null);
  const reconnectAttempts = useRef(0);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const { userData, token, isLoggedIn: signedIn } = useUserStore();
  const updateUrl = useUpdateRequired();
  // A build that must update stays disconnected, like a signed-out one.
  const isLoggedIn = signedIn && updateUrl === null;
  const { addMessage, setTypingStatus } = useChatStore();
  const queryClient = useQueryClient();
  
  const [isConnected, setIsConnected] = useState(false);
  const isManualClose = useRef(false);
  const isPreparing = useRef(false);
  // Whether a socket was ever open: a later open is a reconnect.
  const wasConnected = useRef(false);

  // Catch up on what came while the socket was down (the app was in the
  // background, or the network dropped): the chat on screen, the chat
  // lists, and the event chats.
  const resync = useCallback(() => {
    const chat = useChatStore.getState();
    if (chat.activeConversationId) chat.syncMessages(chat.activeConversationId);
    chat.fetchConversations();
    queryClient.invalidateQueries({ predicate: (q) => q.queryKey[0] === 'events' && (q.queryKey[3] === 'chats' || q.queryKey[3] === 'matches') });
  }, [queryClient]);

  const connect = useCallback(async () => {
    if (!token || !userData?.id || !isLoggedIn) {
      setIsConnected(false);
      return;
    }

    // Don't create another socket if one is already connecting or connected
    if (ws.current && (ws.current.readyState === WebSocket.OPEN || ws.current.readyState === WebSocket.CONNECTING)) {
      return;
    }

    // Access tokens are short-lived and a handshake cannot be retried with a
    // refreshed one, so make sure the token is valid before opening the socket.
    // (The token in the store is the one from login; the current one lives in
    // secure storage and is refreshed there.)
    if (isPreparing.current) return;
    isPreparing.current = true;
    let accessToken: string | null = null;
    let headers: Record<string, string> = {};
    try {
      accessToken = await getValidAccessToken();
      // Sent too, so the server can turn away an outdated build.
      headers = await clientHeaders();
    } finally {
      isPreparing.current = false;
    }
    if (isManualClose.current) return;
    if (!accessToken) {
      scheduleReconnect();
      return;
    }
    if (ws.current && (ws.current.readyState === WebSocket.OPEN || ws.current.readyState === WebSocket.CONNECTING)) {
      return;
    }

    console.log('🔗 WebSocket connection attempt:', reconnectAttempts.current + 1);
    const socket = openSocket(accessToken, headers);
    ws.current = socket;

    socket.onopen = () => {
      if (ws.current !== socket) return;
      console.log('✅ WebSocket Connected');
      reconnectAttempts.current = 0;
      if (wasConnected.current) resync();
      wasConnected.current = true;
      setIsConnected(true);
    };

    socket.onmessage = (e) => {
      if (ws.current !== socket) return;
      try {
        // The one place the socket's data is trusted to be what the server sends.
        handleWsEvent(JSON.parse(e.data) as WsEvent);
      } catch (err) {
        console.error('Failed to parse WS message:', err);
      }
    };

    socket.onclose = (e) => {
      if (ws.current !== socket) return;
      setIsConnected(false);

      if (isManualClose.current) {
        console.log('ℹ️ WebSocket closed intentionally');
        return;
      }

      console.log('⚠️ WebSocket Closed:', e.reason || 'No reason');
      scheduleReconnect();
    };

    socket.onerror = (e) => {
      if (ws.current !== socket) return;
      console.error('❌ WebSocket Error:', e);
      // onerror is usually followed by onclose, but we can ensure it here
      setIsConnected(false);
      if (socket.readyState !== WebSocket.CLOSED) {
        socket.close();
      }
    };
  }, [token, userData?.id, isLoggedIn, resync]);

  const scheduleReconnect = useCallback(() => {
    if (!isLoggedIn || isManualClose.current) return;
    
    // Clear any pending reconnects
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
    }

    const delay = Math.min(MAX_RECONNECT_DELAY, BASE_RECONNECT_DELAY * Math.pow(1.5, reconnectAttempts.current));
    console.log(`📡 Reconnecting in ${Math.round(delay/1000)}s... (attempt ${reconnectAttempts.current + 1})`);
    
    reconnectTimeoutRef.current = setTimeout(() => {
      reconnectAttempts.current++;
      connect();
    }, delay);
  }, [isLoggedIn, connect]);

  const handleWsEvent = (event: WsEvent) =>
    dispatchWsEvent(event, { addMessage, setTypingStatus, userId: userData?.id, queryClient });

  // Proactive check logic
  const checkAndReconnect = useCallback(() => {
    if (isLoggedIn && (!ws.current || ws.current.readyState === WebSocket.CLOSED)) {
      console.log('🚀 Proactive WS check triggered: Attempting reconnection...');
      reconnectAttempts.current = 0; // Reset attempts to connect immediately
      connect();
    }
  }, [isLoggedIn, connect]);

  // AppState Listener (Foreground/Background)
  useEffect(() => {
    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      if (nextAppState === 'active') {
        console.log('📱 App came to foreground, checking WebSocket...');
        // A socket still open may have missed messages while the app was
        // asleep; a closed one resyncs once it reopens.
        if (ws.current?.readyState === WebSocket.OPEN) resync();
        checkAndReconnect();
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);
    return () => subscription.remove();
  }, [checkAndReconnect, resync]);

  // Proactive Event Listener (from API calls)
  useEffect(() => {
    const unsubscribe = wsEvents.on('check-connection', () => {
      checkAndReconnect();
    });
    return unsubscribe;
  }, [checkAndReconnect]);

  // Initial connection and cleanup
  useEffect(() => {
    if (isLoggedIn) {
      isManualClose.current = false;
      connect();
    } else {
      isManualClose.current = true;
      ws.current?.close();
      ws.current = null;
      setIsConnected(false);
    }

    return () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
    };
  }, [isLoggedIn, connect]);

  // For an image message, mediaId is the id returned by uploadMedia().
  const sendMessage = useCallback((conversationId: string, content: string, type: 'text' | 'image' | 'gif' = 'text', metadata = {}, mediaId?: string) => {
    if (ws.current?.readyState !== WebSocket.OPEN) {
      // Reconnecting (the app just woke up, or the network dropped): say so,
      // rather than let the message vanish.
      useToastStore.getState().showToast('Reconnecting… Send it again in a moment.', 'error');
      checkAndReconnect();
      return false;
    }
    ws.current.send(JSON.stringify({
      type: 'SEND_MESSAGE',
      conversation_id: conversationId,
      payload: {
        content,
        message_type: type,
        metadata,
        ...(mediaId ? { media_id: mediaId } : {}),
      }
    }));
    return true;
  }, [checkAndReconnect]);

  const sendTyping = useCallback((conversationId: string, status: 'typing' | 'idle') => {
    if (ws.current?.readyState === WebSocket.OPEN) {
      ws.current.send(JSON.stringify({
        type: status === 'typing' ? 'TYPING_START' : 'TYPING_STOP',
        conversation_id: conversationId,
        payload: {}
      }));
    }
  }, []);

  const sendReadReceipt = useCallback((conversationId: string, messageId: string) => {
    if (ws.current?.readyState === WebSocket.OPEN) {
      ws.current.send(JSON.stringify({
        type: 'MESSAGE_READ',
        conversation_id: conversationId,
        payload: {
          message_id: messageId
        }
      }));
    }
  }, []);

  return (
    <WebSocketContext.Provider value={{ sendMessage, sendTyping, sendReadReceipt, isConnected }}>
      {children}
    </WebSocketContext.Provider>
  );
};
