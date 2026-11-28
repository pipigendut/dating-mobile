// The web keeps no token where a script could read it later: the refresh
// token is an httpOnly cookie the API sets (swipee_refresh), and the access
// token lives in memory only. A reload gets a new one from the cookie.
let access: string | null = null;

export const session = {
  usesCookie: true,

  accessToken: async (): Promise<string | null> => access,

  async save(token: string, _refresh?: string): Promise<void> {
    access = token;
  },

  /** The cookie carries the refresh token. */
  refreshBody: async (): Promise<Record<string, string>> => ({}),

  /** Nothing is kept across loads: the app asks the cookie (restoreSession). */
  stored: async (): Promise<boolean> => false,

  async clear(): Promise<void> {
    access = null;
  },
};
