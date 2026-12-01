/** Opens the chat WebSocket, authenticated with the access token. */
import { Platform } from 'react-native';
import { BASE_URL, API_VERSION } from '../../../lib/api';

export function openSocket(accessToken: string, headers: Record<string, string>): WebSocket {
  // The server identifies the user from the access token, not from a user id.
  // Native sends it as a header; browsers cannot set WebSocket headers, so web
  // falls back to a query parameter.
  const wsBase = `${BASE_URL}/api/${API_VERSION}`.replace('http', 'ws') + '/ws';
  const isWeb = Platform.OS === 'web';
  const wsUrl = isWeb ? `${wsBase}?token=${encodeURIComponent(accessToken)}` : wsBase;

  return isWeb
    ? new WebSocket(wsUrl)
    : // React Native's WebSocket takes request headers as a third argument.
      new (WebSocket as any)(wsUrl, null, { headers: { ...headers, Authorization: `Bearer ${accessToken}` } }) as WebSocket;
}
