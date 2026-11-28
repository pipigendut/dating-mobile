import { storage } from './storage';

const ACCESS_KEY = 'auth_token';
const REFRESH_KEY = 'auth_refresh_token';

/**
 * Where the signed-in session's tokens live. On the phones both are in the
 * system's secure storage; the web keeps them out of the page's storage
 * (session.web.ts).
 */
export const session = {
  /** The refresh token is a cookie the browser sends (web only). */
  usesCookie: false,

  accessToken: (): Promise<string | null> => storage.getItem(ACCESS_KEY),

  /** Stores a new pair; refresh is what the server returned with it. */
  async save(access: string, refresh?: string): Promise<void> {
    await storage.setItem(ACCESS_KEY, access);
    if (refresh) await storage.setItem(REFRESH_KEY, refresh);
  },

  /** What /auth/refresh needs besides the device id. */
  async refreshBody(): Promise<Record<string, string>> {
    const refresh = await storage.getItem(REFRESH_KEY);
    if (!refresh) throw new Error('No refresh token available');
    return { refresh_token: refresh };
  },

  /** A session kept from an earlier launch, known without the network. */
  async stored(): Promise<boolean> {
    return !!(await storage.getItem(ACCESS_KEY)) && !!(await storage.getItem(REFRESH_KEY));
  },

  async clear(): Promise<void> {
    await storage.deleteItem(ACCESS_KEY);
    await storage.deleteItem(REFRESH_KEY);
  },
};
