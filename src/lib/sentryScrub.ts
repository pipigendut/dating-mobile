/**
 * What leaves the app in an error report. A dating app's errors can carry
 * emails, tokens, one-time codes and chat text, so reports keep only what
 * finds the bug: the stack, the screen, the endpoint, the status. Pure
 * functions, so they are tested without the SDK.
 */

const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
// JWTs (access, signup and email tokens) and Bearer headers.
const JWT = /eyJ[\w-]+\.[\w-]+\.[\w-]+/g;
const BEARER = /Bearer\s+[\w.~+/=-]+/gi;
// Long hex or base64 strings: refresh tokens, push tokens, API keys.
const LONG_SECRET = /\b[A-Za-z0-9_-]{32,}\b/g;
// Six digits on their own: an emailed code.
const CODE = /\b\d{6}\b/g;

/** Redacts emails, tokens and one-time codes from free text. */
export function scrubText(text: string): string {
  return text
    .replace(JWT, '[token]')
    .replace(BEARER, 'Bearer [token]')
    .replace(EMAIL, '[email]')
    .replace(LONG_SECRET, '[secret]')
    .replace(CODE, '[code]');
}

/** A URL without its query string and fragment, which may carry tokens. */
export function scrubUrl(url: string): string {
  const cut = url.search(/[?#]/);
  return scrubText(cut === -1 ? url : url.slice(0, cut));
}

// Keys whose values are secrets: password, refresh_token, id_token, code...
// but not status_code.
const SECRET_KEY = /(^|[_-])(password|token|secret|authorization|cookie|api[_-]?key)s?$|^(code|otp)$/i;

type Json = null | boolean | number | string | Json[] | { [key: string]: Json };

/** Applies scrubText to every string in a value, up to a few levels deep. */
export function scrubDeep<T>(value: T, depth = 0): T {
  if (typeof value === 'string') return scrubText(value) as T;
  if (depth > 5 || value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map((v) => scrubDeep(v, depth + 1)) as T;
  const out: Record<string, Json> = {};
  for (const [k, v] of Object.entries(value as Record<string, Json>)) {
    out[k] = SECRET_KEY.test(k) ? '[redacted]' : scrubDeep(v, depth + 1);
  }
  return out as T;
}

/** The parts of a Sentry event this app sends, structurally typed. */
export interface ScrubbableEvent {
  message?: string;
  user?: { id?: string | number; [key: string]: unknown };
  request?: { url?: string; data?: unknown; cookies?: unknown; headers?: unknown; query_string?: unknown };
  exception?: { values?: { value?: string }[] };
  breadcrumbs?: ScrubbableBreadcrumb[];
  extra?: Record<string, unknown>;
  contexts?: Record<string, unknown>;
}

export interface ScrubbableBreadcrumb {
  category?: string;
  message?: string;
  data?: Record<string, unknown>;
}

/** Cleans an event before it is sent. */
export function scrubEvent<E extends ScrubbableEvent>(event: E): E {
  if (event.message) event.message = scrubText(event.message);
  // Only the user's ID: no email, name or address.
  if (event.user) event.user = event.user.id !== undefined ? { id: event.user.id } : undefined;
  if (event.request) {
    event.request = event.request.url ? { url: scrubUrl(event.request.url) } : {};
  }
  for (const ex of event.exception?.values ?? []) {
    if (ex.value) ex.value = scrubText(ex.value);
  }
  if (event.breadcrumbs) {
    event.breadcrumbs = event.breadcrumbs.map((b) => scrubBreadcrumb(b)).filter((b): b is ScrubbableBreadcrumb => b !== null);
  }
  if (event.extra) event.extra = scrubDeep(event.extra);
  if (event.contexts) event.contexts = scrubDeep(event.contexts);
  return event;
}

/** Cleans a breadcrumb; null drops it. */
export function scrubBreadcrumb<B extends ScrubbableBreadcrumb>(crumb: B): B | null {
  if (crumb.message) crumb.message = scrubText(crumb.message);
  if (crumb.data) {
    const data = { ...crumb.data };
    if (typeof data.url === 'string') data.url = scrubUrl(data.url);
    // Request and response bodies never go in a report.
    delete data.body;
    delete data.request_body;
    delete data.response_body;
    crumb.data = scrubDeep(data);
  }
  return crumb;
}
