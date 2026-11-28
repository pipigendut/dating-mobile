import { authService } from '../auth';

// jest.mock is hoisted above the import; `mock*` names may be used inside it.
const mockPost = jest.fn(async (_url: string, _body: unknown) => ({ data: { token: 't', refresh_token: 'r' } }));
jest.mock('../../../lib/api', () => ({ __esModule: true, default: { post: (url: string, body: unknown) => mockPost(url, body) } }));

const mockToken = jest.fn<Promise<string | undefined>, []>();
jest.mock('../../notifications/pushToken', () => ({ currentPushToken: () => mockToken() }));

jest.mock('../../../utils/device', () => ({
  getDeviceId: async () => 'phone-1',
  getDeviceInfo: async () => ({
    deviceId: 'phone-1',
    deviceName: "Ayu's iPhone",
    deviceModel: 'iPhone 15',
    osVersion: 'iOS 18.1',
    appVersion: '1.2.0',
  }),
}));

const sentDevice = () => (mockPost.mock.calls[mockPost.mock.calls.length - 1][1] as { device: Record<string, string> }).device;

beforeEach(() => {
  mockPost.mockClear();
  mockToken.mockReset();
});

describe('signing in sends the device', () => {
  it('with its push token when notifications are allowed, so push works at once', async () => {
    mockToken.mockResolvedValue('push-token-1');
    await authService.login({ email: 'a@b.co', password: 'password1' });
    expect(mockPost).toHaveBeenCalledWith('/auth/login', expect.anything());
    expect(sentDevice()).toEqual({
      device_id: 'phone-1',
      device_name: "Ayu's iPhone",
      device_model: 'iPhone 15',
      os_version: 'iOS 18.1',
      app_version: '1.2.0',
      fcm_token: 'push-token-1',
    });
  });

  it('without a push token when notifications are not allowed', async () => {
    mockToken.mockResolvedValue(undefined);
    await authService.register({ email: 'a@b.co', password: 'password1', full_name: 'Ayu', date_of_birth: '1998-01-01' } as any);
    expect(sentDevice()).not.toHaveProperty('fcm_token');
    expect(sentDevice().device_id).toBe('phone-1');
  });

  it('the same way for Google', async () => {
    mockToken.mockResolvedValue('push-token-2');
    await authService.googleLogin({ email: 'a@b.co', google_id: 'g1', full_name: 'Ayu' } as any);
    expect(mockPost).toHaveBeenCalledWith('/auth/google', expect.anything());
    expect(sentDevice().fcm_token).toBe('push-token-2');
  });
});
