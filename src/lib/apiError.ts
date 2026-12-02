import { errorCode } from './requestId';

/**
 * What to tell the user about a failed API call: the server's message, else
 * fallback. A failure on the server's side (or no answer) adds its error
 * code, so a report of it can be found in the server's logs.
 */
export function apiMessage(err: unknown, fallback: string): string {
  const message = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || fallback;
  return withErrorCode(message, err);
}

/** message, with the error code of err when it is a failure on the server's side. */
export function withErrorCode(message: string, err: unknown): string {
  const code = errorCode(err);
  return code ? `${message}\n\nError code: ${code}` : message;
}
