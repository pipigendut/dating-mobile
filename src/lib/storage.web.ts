// The browser has no secure store, so on the web these values (tokens too)
// live in localStorage, readable by any script on the page.
export const storage = {
  getItem: async (key: string): Promise<string | null> => window.localStorage.getItem(key),
  setItem: async (key: string, value: string): Promise<void> => window.localStorage.setItem(key, value),
  deleteItem: async (key: string): Promise<void> => window.localStorage.removeItem(key),
};
