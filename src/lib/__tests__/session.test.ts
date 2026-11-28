const mockStore = new Map<string, string>();
jest.mock('../storage', () => ({
  storage: {
    getItem: async (k: string) => mockStore.get(k) ?? null,
    setItem: async (k: string, v: string) => void mockStore.set(k, v),
    deleteItem: async (k: string) => void mockStore.delete(k),
  },
}));

import { session as phone } from '../session';
import { session as web } from '../session.web';

describe('session on the phones', () => {
  beforeEach(() => mockStore.clear());

  it('keeps both tokens in secure storage across launches', async () => {
    expect(await phone.stored()).toBe(false);
    await phone.save('access-1', 'refresh-1');
    expect(await phone.stored()).toBe(true);
    expect(await phone.accessToken()).toBe('access-1');
    expect(await phone.refreshBody()).toEqual({ refresh_token: 'refresh-1' });
    await phone.clear();
    expect(await phone.stored()).toBe(false);
    await expect(phone.refreshBody()).rejects.toThrow();
  });
});

describe('session on the web', () => {
  beforeEach(() => mockStore.clear());

  it('keeps the access token in memory only; the refresh token is the cookie', async () => {
    await web.save('access-1', 'ignored');
    expect(await web.accessToken()).toBe('access-1');
    expect(mockStore.size).toBe(0);
    expect(await web.refreshBody()).toEqual({});
    expect(web.usesCookie).toBe(true);
    // A reload asks the cookie instead.
    expect(await web.stored()).toBe(false);
    await web.clear();
    expect(await web.accessToken()).toBeNull();
  });
});
