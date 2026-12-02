import axios from 'axios';
import { session } from './session';
import { authEvents } from '../utils/authEvents';
import { wsEvents } from '../utils/wsEvents';
import { updateRequired } from '../utils/updateRequired';
import { clientHeaders, getDeviceId } from '../utils/device';
import { required } from './env';
import { reportApiError } from './sentry';
import { REQUEST_ID_HEADER, newRequestId } from './requestId';

export const API_VERSION = 'v1';

export const BASE_URL = required('EXPO_PUBLIC_API_URL', process.env.EXPO_PUBLIC_API_URL);
const BASIC_AUTH_USER = required('EXPO_PUBLIC_BASIC_AUTH_USER', process.env.EXPO_PUBLIC_BASIC_AUTH_USER);
const BASIC_AUTH_PASS = required('EXPO_PUBLIC_BASIC_AUTH_PASS', process.env.EXPO_PUBLIC_BASIC_AUTH_PASS);

// ---------------------------------------------------------------------------
// Access token handling, shared by the HTTP client and the WebSocket.
// ---------------------------------------------------------------------------

let refreshInFlight: Promise<string> | null = null;

/**
 * Exchanges the refresh token for a new access token and stores both.
 * Concurrent callers share a single request: the refresh token is rotated on
 * use, so two parallel refreshes would invalidate each other.
 */
export const refreshAccessToken = (): Promise<string> => {
  if (!refreshInFlight) {
    refreshInFlight = (async () => {
      const body = { ...(await session.refreshBody()), device_id: await getDeviceId() };
      const { data } = await axios.post(`${BASE_URL}/api/${API_VERSION}/auth/refresh`, body, {
        headers: { 'Content-Type': 'application/json', ...(await clientHeaders()), [REQUEST_ID_HEADER]: newRequestId() },
        timeout: 10000,
        withCredentials: session.usesCookie,
      });

      // A plain axios call: the response is the API envelope { data: {...} }.
      const newAccessToken = data?.data?.token;
      const newRefreshToken = data?.data?.refresh_token;
      if (!newAccessToken || (!session.usesCookie && !newRefreshToken)) {
        throw new Error('Refresh response missing token fields');
      }

      await session.save(newAccessToken, newRefreshToken);
      return newAccessToken as string;
    })().finally(() => {
      refreshInFlight = null;
    });
  }
  return refreshInFlight;
};

/**
 * The session kept from before, as an access token: on the phones the stored
 * one, on the web a new one from the refresh cookie. Null when signed out.
 */
export const restoreSession = async (): Promise<string | null> => {
  if (await session.stored()) return session.accessToken();
  if (!session.usesCookie) return null;
  try {
    return await refreshAccessToken();
  } catch {
    return null;
  }
};

/** Expiry time of a JWT in milliseconds, or null when it cannot be read. */
const tokenExpiresAt = (token: string): number | null => {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = payload + '='.repeat((4 - (payload.length % 4)) % 4);
    const exp = JSON.parse((globalThis as any).atob(padded)).exp;
    return typeof exp === 'number' ? exp * 1000 : null;
  } catch {
    return null;
  }
};

/**
 * Returns an access token that is still valid, refreshing it first when it has
 * expired or is about to. Returns null when there is none or the refresh failed.
 *
 * HTTP requests recover from an expired token through the 401 handler below. A
 * WebSocket handshake cannot, so the socket asks for a valid token up front.
 */
export const getValidAccessToken = async (): Promise<string | null> => {
  const token = await session.accessToken();
  if (!token) return null;

  const expiresAt = tokenExpiresAt(token);
  const SAFETY_MARGIN_MS = 30 * 1000;
  if (expiresAt === null || expiresAt - Date.now() > SAFETY_MARGIN_MS) {
    return token;
  }

  try {
    return await refreshAccessToken();
  } catch (err) {
    console.warn('Access token refresh failed:', err);
    return null;
  }
};

const createInstance = (version: string) => {
  const instance = axios.create({
    baseURL: `${BASE_URL}/api/${version}`,
    timeout: 10000,
    // The web app's refresh token is a cookie the API sets and reads.
    withCredentials: session.usesCookie,
    headers: {
      'Content-Type': 'application/json',
    },
    paramsSerializer: {
      indexes: null // to send genders=1&genders=2 instead of genders[0]=1&genders[1]=2
    }
  });

  // Request Interceptor for Injection Token
  instance.interceptors.request.use(
    async (config) => {
      Object.assign(config.headers, await clientHeaders());
      // Its id in the server's logs (kept when the request is retried).
      if (!config.headers[REQUEST_ID_HEADER]) config.headers[REQUEST_ID_HEADER] = newRequestId();
      const token = await session.accessToken();
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    },
    (error) => {
      return Promise.reject(error);
    }
  );

  let isRefreshing = false;
  let failedQueue: { resolve: (token: string) => void; reject: (err: any) => void }[] = [];

  const processQueue = (error: any, token: string | null = null) => {
    failedQueue.forEach(prom => {
      if (error) {
        prom.reject(error);
      } else {
        prom.resolve(token!);
      }
    });
    failedQueue = [];
  };

  const forceLogout = async () => {
    await session.clear();
    authEvents.emit('logout');
  };

  // Response Interceptor for Error Normalization and Refresh Token
  instance.interceptors.response.use(
    (response) => {
      // Trigger a WebSocket connection check on every successful API response
      // This ensures proactive reconnection when the user is active.
      wsEvents.emit('check-connection');

      if (response.data && response.data.data !== undefined) {
        return {
          ...response,
          data: response.data.data
        };
      }
      return response;
    },
    async (error) => {
      // An outdated build: the app shows the update screen; nothing to retry.
      if (updateRequired.noteError(error)) return Promise.reject(error);
      reportApiError(error);
      const originalRequest = error.config;

      if (error.response?.status === 401 && originalRequest._isRefreshRequest) {
        isRefreshing = false;
        processQueue(error, null);
        await forceLogout();
        return Promise.reject(error);
      }

      if (error.response?.status === 401 && !originalRequest._retry) {
        if (isRefreshing) {
          return new Promise((resolve, reject) => {
            failedQueue.push({ resolve, reject });
          }).then(token => {
            originalRequest.headers.Authorization = 'Bearer ' + token;
            return instance(originalRequest);
          }).catch(err => {
            return Promise.reject(err);
          });
        }

        originalRequest._retry = true;
        isRefreshing = true;

        // refreshAccessToken is shared with the WebSocket, so only one refresh
        // runs at a time across the whole app.
        let newAccessToken: string;
        try {
          newAccessToken = await refreshAccessToken();
        } catch (err) {
          processQueue(err, null);
          // Only a failed refresh ends the session; an outdated build keeps it
          // for after the update.
          if (!updateRequired.noteError(err)) await forceLogout();
          return Promise.reject(err);
        } finally {
          isRefreshing = false;
        }

        instance.defaults.headers.common['Authorization'] = `Bearer ${newAccessToken}`;
        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        processQueue(null, newAccessToken);

        // A failure of the retried request itself is returned to the caller
        // like any other error; it must not log the user out.
        return instance(originalRequest);
      }

      return Promise.reject(error);
    }
  );

  return instance;
};

// Default instance for login-required endpoints (uses Bearer token)
export const apiV1 = createInstance(API_VERSION);

// Special instance for pre-login/public-ish endpoints (uses Basic Auth)
export const basicApiV1 = axios.create({
  baseURL: `${BASE_URL}/api/${API_VERSION}`,
  timeout: 10000,
  // Sign-ins set the web app's refresh cookie.
  withCredentials: session.usesCookie,
  headers: {
    'Content-Type': 'application/json',
  },
  auth: {
    username: BASIC_AUTH_USER,
    password: BASIC_AUTH_PASS,
  },
});

basicApiV1.interceptors.request.use(async (config) => {
  Object.assign(config.headers, await clientHeaders());
  return config;
});

// Normalization interceptor for basicApiV1
basicApiV1.interceptors.response.use((response) => {
  if (response.data && response.data.data !== undefined) {
    return {
      ...response,
      data: response.data.data,
    };
  }
  return response;
}, (error) => {
  if (!updateRequired.noteError(error)) reportApiError(error);
  return Promise.reject(error);
});

export default apiV1;
