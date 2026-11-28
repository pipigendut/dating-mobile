// The API clients turn a 426 "update_required" into the app-wide update
// state, without signing the user out.
import type { AxiosInstance, InternalAxiosRequestConfig } from 'axios';

process.env.EXPO_PUBLIC_API_URL = process.env.EXPO_PUBLIC_API_URL || 'https://api.test';
process.env.EXPO_PUBLIC_BASIC_AUTH_USER = process.env.EXPO_PUBLIC_BASIC_AUTH_USER || 'user';
process.env.EXPO_PUBLIC_BASIC_AUTH_PASS = process.env.EXPO_PUBLIC_BASIC_AUTH_PASS || 'pass';

const mockClear = jest.fn(async () => {});
jest.mock('../session', () => ({
  session: {
    usesCookie: false,
    accessToken: async () => 'access-1',
    save: async () => {},
    refreshBody: async () => ({ refresh_token: 'refresh-1' }),
    stored: async () => true,
    clear: () => mockClear(),
  },
}));
jest.mock('../../utils/device', () => ({
  clientHeaders: async () => ({ 'X-Client-Platform': 'ios', 'X-App-Version': '1.0.0', 'X-Device-ID': 'phone-1' }),
  getDeviceId: async () => 'phone-1',
}));
const mockReport = jest.fn();
jest.mock('../sentry', () => ({ reportApiError: (e: unknown) => mockReport(e) }));

const STORE_URL = 'https://apps.apple.com/app/id1';
const updateBody = { status: 426, message: 'Update Swipee to keep using it', errors: { code: 'update_required', update_url: STORE_URL } };

type Modules = {
  api: typeof import('../api');
  axios: typeof import('axios');
  updateRequired: typeof import('../../utils/updateRequired').updateRequired;
  authEvents: typeof import('../../utils/authEvents').authEvents;
};

/** Fresh modules for each test: the update state lasts for the app's life. */
const load = (os: 'ios' | 'web' = 'ios'): Modules => {
  let mods!: Modules;
  jest.isolateModules(() => {
    jest.doMock('react-native', () => ({ Platform: { OS: os } }));
    mods = {
      api: require('../api'),
      axios: require('axios'),
      updateRequired: require('../../utils/updateRequired').updateRequired,
      authEvents: require('../../utils/authEvents').authEvents,
    };
  });
  return mods;
};

/** Every request through the instance gets this answer. */
const answer = (axios: Modules['axios'], instance: AxiosInstance, status: number, data: unknown) => {
  instance.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
    const response = { status, data, headers: {}, config, statusText: '' };
    if (status < 400) return response;
    throw new axios.AxiosError('failed', 'ERR_BAD_REQUEST', config, null, response);
  };
};

beforeEach(() => {
  mockClear.mockClear();
  mockReport.mockClear();
});

describe('a 426 update_required', () => {
  it('from the signed-in client asks for the update, keeps the session and is not reported', async () => {
    const { api, axios, updateRequired, authEvents } = load();
    const logout = jest.fn();
    authEvents.on('logout', logout);
    answer(axios, api.apiV1, 426, updateBody);

    await expect(api.apiV1.get('/users/me')).rejects.toBeTruthy();
    expect(updateRequired.get()).toBe(STORE_URL);
    expect(logout).not.toHaveBeenCalled();
    expect(mockClear).not.toHaveBeenCalled();
    expect(mockReport).not.toHaveBeenCalled();
  });

  it('from the basic-auth client asks for the update', async () => {
    const { api, axios, updateRequired } = load();
    answer(axios, api.basicApiV1, 426, updateBody);

    await expect(api.basicApiV1.get('/master/genders')).rejects.toBeTruthy();
    expect(updateRequired.get()).toBe(STORE_URL);
  });

  it('during a token refresh does not sign the user out', async () => {
    const { api, axios, updateRequired, authEvents } = load();
    const logout = jest.fn();
    authEvents.on('logout', logout);
    answer(axios, api.apiV1, 401, { status: 401, message: 'expired' });
    const post = jest.spyOn(axios.default, 'post').mockRejectedValue(
      new axios.AxiosError('failed', 'ERR_BAD_REQUEST', undefined, null, { status: 426, data: updateBody } as any),
    );

    await expect(api.apiV1.get('/users/me')).rejects.toBeTruthy();
    expect(post).toHaveBeenCalled();
    expect(updateRequired.get()).toBe(STORE_URL);
    expect(logout).not.toHaveBeenCalled();
    expect(mockClear).not.toHaveBeenCalled();
    post.mockRestore();
  });

  it('tells the screen once', async () => {
    const { api, axios, updateRequired } = load();
    const listener = jest.fn();
    updateRequired.on(listener);
    answer(axios, api.basicApiV1, 426, updateBody);

    await expect(api.basicApiV1.get('/a')).rejects.toBeTruthy();
    await expect(api.basicApiV1.get('/b')).rejects.toBeTruthy();
    expect(listener).toHaveBeenCalledTimes(1);
  });
});

describe('other answers leave the app as it is', () => {
  it.each([
    [426, { status: 426, errors: { code: 'something_else' } }],
    [400, { status: 400, errors: { code: 'update_required', update_url: STORE_URL } }],
    [500, { status: 500, message: 'oops' }],
  ])('%i', async (status, body) => {
    const { api, axios, updateRequired } = load();
    answer(axios, api.basicApiV1, status, body);

    await expect(api.basicApiV1.get('/x')).rejects.toBeTruthy();
    expect(updateRequired.get()).toBeNull();
    expect(mockReport).toHaveBeenCalled();
  });

  it('a 426 on the web, which updates itself', async () => {
    const { api, axios, updateRequired } = load('web');
    answer(axios, api.basicApiV1, 426, updateBody);

    await expect(api.basicApiV1.get('/x')).rejects.toBeTruthy();
    expect(updateRequired.get()).toBeNull();
  });
});
