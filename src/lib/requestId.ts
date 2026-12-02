/**
 * Every API request carries a UUID in X-Request-ID. The server writes it on
 * each of its log lines for that request and sends it back, so a failure the
 * user reports by its code is found in the server's logs.
 */

export const REQUEST_ID_HEADER = 'X-Request-ID';

/** A random UUID (v4). */
export function newRequestId(): string {
  const c = (globalThis as { crypto?: { randomUUID?: () => string } }).crypto;
  if (c?.randomUUID) return c.randomUUID();
  // React Native has no crypto: random enough to tell requests apart.
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (ch) => {
    const r = (Math.random() * 16) | 0;
    return (ch === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

/** The id of the request an error came from (the server's, else the one sent). */
export function requestIdOf(err: unknown): string | undefined {
  const e = err as { response?: { headers?: Record<string, string> }; config?: { headers?: Record<string, string> } };
  return e?.response?.headers?.['x-request-id'] || e?.config?.headers?.[REQUEST_ID_HEADER] || undefined;
}

/**
 * The short code to show for a failure that is the server's or the network's
 * (a 5xx, or no response): the start of the request id, enough to find it in
 * the logs. None for an answer about what the user did (a 4xx).
 */
export function errorCode(err: unknown): string | undefined {
  const status = (err as { response?: { status?: number } })?.response?.status;
  return codeOf(requestIdOf(err), status);
}

/** The error code for a request id and status: none for a 4xx. */
export function codeOf(requestId: string | undefined, status?: number): string | undefined {
  if (status !== undefined && status < 500) return undefined;
  return requestId?.slice(0, 8);
}
