import * as Sentry from '@sentry/react-native';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { appVersion } from '../utils/device';
import { scrubBreadcrumb, scrubEvent, scrubUrl } from './sentryScrub';
import { requestIdOf } from './requestId';

/**
 * Error reporting. Crashes, uncaught errors and rejected promises are sent to
 * Sentry on iOS, Android and the web, plus API answers of 5xx and requests
 * that never got an answer. Errors only: no tracing, no session replay.
 *
 * It is on when EXPO_PUBLIC_SENTRY_DSN is set. Reports carry the user's ID
 * and nothing else about them (see sentryScrub).
 */

const DSN = process.env.EXPO_PUBLIC_SENTRY_DSN;
export const sentryEnabled = !!DSN;

let started = false;

export function initSentry() {
  if (!sentryEnabled || started) return;
  started = true;
  Sentry.init({
    dsn: DSN,
    environment: (Constants.expoConfig?.extra?.appEnv as string | undefined) ?? (__DEV__ ? 'development' : 'production'),
    release: `swipee@${appVersion()}`,
    sendDefaultPii: false,
    tracesSampleRate: 0,
    attachScreenshot: false,
    attachViewHierarchy: false,
    maxBreadcrumbs: 50,
    beforeSend: (event) => scrubEvent(event),
    beforeBreadcrumb: (crumb) => scrubBreadcrumb(crumb),
  });
  // Where the report comes from: ios, android or web. The SDK's os.name says
  // the device's system, which is "Android" for the web app in Chrome on an
  // Android phone too; this one tells the app apart from the web app.
  Sentry.setTag('app.platform', Platform.OS);
}

/** Tags reports with the signed-in user, by ID only (null when signed out). */
export function setSentryUser(id: string | undefined) {
  if (sentryEnabled) Sentry.setUser(id ? { id } : null);
}

/**
 * Reports an API failure worth knowing about: a 5xx, or no answer at all
 * (timeouts, unreachable server). 4xx are the app being told no, not bugs.
 */
export function reportApiError(error: any) {
  if (!sentryEnabled || error?.__CANCEL__ || error?.code === 'ERR_CANCELED') return;
  const status: number | undefined = error?.response?.status;
  if (status !== undefined && status < 500) return;

  const config = error?.config ?? {};
  const method = String(config.method ?? 'get').toUpperCase();
  const path = scrubUrl(String(config.url ?? ''));
  Sentry.withScope((scope) => {
    scope.setTag('api.method', method);
    scope.setTag('api.status', status === undefined ? 'no_response' : String(status));
    // Finds the request in the server's logs.
    const requestId = requestIdOf(error);
    if (requestId) scope.setTag('request_id', requestId);
    // One issue per endpoint and status, not one per request.
    scope.setFingerprint(['api', method, path, String(status ?? 'no_response')]);
    scope.setContext('api', { method, path, status: status ?? null, code: error?.code ?? null });
    Sentry.captureMessage(`API ${method} ${path} ${status ?? 'no response'}`, 'error');
  });
}

export { Sentry };
