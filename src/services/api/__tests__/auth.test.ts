import { authService, signInMethodsRefusal } from '../auth';

// jest.mock is hoisted above the import; `mock*` names may be used inside it.
const mockPost = jest.fn(async (_url: string, _body: unknown, _config?: unknown) => ({ data: { token: 't', refresh_token: 'r' } }));
jest.mock('../../../lib/api', () => ({
  __esModule: true,
  default: { post: (url: string, body: unknown, config?: unknown) => (config ? mockPost(url, body, config) : mockPost(url, body)) },
}));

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
    await authService.login({ email: 'a@b.co', password: 'password1' }, undefined);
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

  it('the same way for Google, with only the ID token for who the user is', async () => {
    mockToken.mockResolvedValue('push-token-2');
    await authService.providerSignIn('google', 'id-token-1');
    expect(mockPost).toHaveBeenCalledWith('/auth/google', expect.anything());
    const body = mockPost.mock.calls[mockPost.mock.calls.length - 1][1] as Record<string, unknown>;
    expect(body.id_token).toBe('id-token-1');
    expect(body).not.toHaveProperty('email');
    expect(sentDevice().fcm_token).toBe('push-token-2');
  });

  it('and when finishing a Google sign-up', async () => {
    await authService.providerRegister('google', 'signup-1', { full_name: 'Ayu', date_of_birth: '1998-01-01' });
    expect(mockPost).toHaveBeenCalledWith('/auth/google/register', expect.objectContaining({ signup_token: 'signup-1', full_name: 'Ayu' }));
    expect(sentDevice().device_id).toBe('phone-1');
  });
});

describe('signInMethodsRefusal', () => {
  it('reads the methods of a 409 that names them, and nothing else', () => {
    const refusal = { code: 'password_not_set', methods: ['google'] };
    expect(signInMethodsRefusal({ response: { status: 409, data: { errors: refusal } } })).toEqual(refusal);
    expect(signInMethodsRefusal({ response: { status: 409, data: { errors: { code: 'email_mismatch' } } } })).toBeNull();
    expect(signInMethodsRefusal({ response: { status: 401, data: { errors: refusal } } })).toBeNull();
    expect(signInMethodsRefusal(new Error('network'))).toBeNull();
  });
});

describe('emailed codes', () => {
  it('ask, verify and reset at their endpoints', async () => {
    await authService.requestEmailCode('a@b.co', 'sign_up', undefined);
    expect(mockPost).toHaveBeenLastCalledWith('/auth/email-codes', { email: 'a@b.co', purpose: 'sign_up' });
    await authService.verifyEmailCode('a@b.co', '123456');
    expect(mockPost).toHaveBeenLastCalledWith('/auth/email-codes/verify', { email: 'a@b.co', code: '123456' });
    await authService.resetPassword('a@b.co', '123456', 'new-password');
    expect(mockPost).toHaveBeenLastCalledWith('/auth/password-reset', { email: 'a@b.co', code: '123456', password: 'new-password' });
  });

  it('send the Turnstile token the server asks for, when there is one', async () => {
    const header = { headers: { 'X-Turnstile-Token': 'ts-1' } };
    await authService.requestEmailCode('a@b.co', 'password_reset', 'ts-1');
    expect(mockPost).toHaveBeenLastCalledWith('/auth/email-codes', { email: 'a@b.co', purpose: 'password_reset' }, header);
    await authService.login({ email: 'a@b.co', password: 'password1' }, 'ts-1');
    expect(mockPost).toHaveBeenLastCalledWith('/auth/login', expect.anything(), header);
    await authService.checkEmail('a@b.co', 'ts-1');
    expect(mockPost).toHaveBeenLastCalledWith('/auth/check-email', { email: 'a@b.co' }, header);
  });

  it('send the email token with an email sign-up', async () => {
    await authService.register({ email: 'a@b.co', password: 'password1', email_token: 'et-1', full_name: 'Ayu', date_of_birth: '1998-01-01' });
    expect(mockPost).toHaveBeenLastCalledWith('/auth/register', expect.objectContaining({ email_token: 'et-1' }));
  });
});
