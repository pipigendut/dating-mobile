import { scrubBreadcrumb, scrubEvent, scrubText, scrubUrl } from '../sentryScrub';

describe('scrubText', () => {
  it('redacts emails, tokens and codes', () => {
    const jwt = 'eyJhbGciOiJIUzI1NiJ9.eyJ1c2VyX2lkIjoiMSJ9.c2lnbmF0dXJlLXNpZ25hdHVyZQ';
    expect(scrubText(`login failed for Ana@Example.com`)).toBe('login failed for [email]');
    expect(scrubText(`token ${jwt}`)).toBe('token [token]');
    expect(scrubText('Authorization: Bearer abc.def-ghi')).toBe('Authorization: Bearer [token]');
    expect(scrubText('refresh 9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08')).toBe('refresh [secret]');
    expect(scrubText('your code is 123456')).toBe('your code is [code]');
  });

  it('keeps what finds the bug', () => {
    expect(scrubText("TypeError: Cannot read property 'id' of undefined")).toBe("TypeError: Cannot read property 'id' of undefined");
    expect(scrubText('Request failed with status code 500')).toBe('Request failed with status code 500');
  });
});

describe('scrubUrl', () => {
  it('drops the query string', () => {
    expect(scrubUrl('https://api.test/api/v1/swipe/candidates?latitude=-6.2&longitude=106.8')).toBe('https://api.test/api/v1/swipe/candidates');
    expect(scrubUrl('https://api.test/users/me#a')).toBe('https://api.test/users/me');
  });
});

describe('scrubEvent', () => {
  it('keeps only the user id and the request url', () => {
    const event = scrubEvent({
      user: { id: 'u1', email: 'ana@example.com', username: 'Ana' },
      request: { url: 'https://api.test/auth/login?x=1', data: { password: 'secret1' }, headers: { Authorization: 'Bearer x' } },
      exception: { values: [{ value: 'failed for ana@example.com' }] },
      extra: { body: { email: 'ana@example.com', password: 'p', nested: { refresh_token: 'r' } } },
    });
    expect(event.user).toEqual({ id: 'u1' });
    expect(event.request).toEqual({ url: 'https://api.test/auth/login' });
    expect(event.exception?.values?.[0].value).toBe('failed for [email]');
    expect(event.extra).toEqual({ body: { email: '[email]', password: '[redacted]', nested: { refresh_token: '[redacted]' } } });
  });
});

describe('scrubBreadcrumb', () => {
  it('drops bodies and query strings of requests', () => {
    const crumb = scrubBreadcrumb({
      category: 'xhr',
      data: { url: 'https://api.test/auth/email-codes/verify?email=a@b.co', method: 'POST', status_code: 400, body: '{"code":"123456"}' },
    });
    expect(crumb?.data).toEqual({ url: 'https://api.test/auth/email-codes/verify', method: 'POST', status_code: 400 });
  });

  it('scrubs console messages', () => {
    expect(scrubBreadcrumb({ category: 'console', message: '[LoginScreen] Attempting login for: ana@example.com' })?.message).toBe(
      '[LoginScreen] Attempting login for: [email]',
    );
  });
});
