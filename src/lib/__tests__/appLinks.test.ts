process.env.EXPO_PUBLIC_WEB_URL = 'https://app.example.com/';

const { parseAppLink, WEB_URL } = require('../appLinks') as typeof import('../appLinks');
const { APP_LINK_PATHS } = require('../../../app-identity');

const UUID = '3f2b8c1e-9a4d-4e6f-8b2a-1c3d5e7f9a0b';

describe('parseAppLink', () => {
  it('reads the https links on the web app', () => {
    expect(WEB_URL).toBe('https://app.example.com');
    expect(parseAppLink(`${WEB_URL}/event-invite/abc_D-1`)).toEqual({ kind: 'event_invite', token: 'abc_D-1' });
    expect(parseAppLink(`${WEB_URL}/invite/xyz`)).toEqual({ kind: 'group_invite', token: 'xyz' });
    expect(parseAppLink(`${WEB_URL}/events`)).toEqual({ kind: 'events' });
    expect(parseAppLink(`${WEB_URL}/events/${UUID.toUpperCase()}`)).toEqual({ kind: 'event', eventId: UUID });
    expect(parseAppLink(`${WEB_URL}/redeem?code=WELCOME%202026`)).toEqual({ kind: 'redeem', code: 'WELCOME 2026' });
    expect(parseAppLink(`${WEB_URL}/redeem`)).toEqual({ kind: 'redeem', code: undefined });
  });

  it('reads swipee:// links', () => {
    expect(parseAppLink('swipee://event-invite/abc')).toEqual({ kind: 'event_invite', token: 'abc' });
    expect(parseAppLink('swipee://invite/abc/')).toEqual({ kind: 'group_invite', token: 'abc' });
  });

  it('ignores other sites and unknown pages', () => {
    expect(parseAppLink('https://evil.example/event-invite/abc')).toBeNull();
    expect(parseAppLink(`${WEB_URL}/`)).toBeNull();
    expect(parseAppLink(`${WEB_URL}/events/not-an-id`)).toBeNull();
    expect(parseAppLink(`${WEB_URL}/event-invite/a/b`)).toBeNull();
    expect(parseAppLink('swipee://somewhere')).toBeNull();
    expect(parseAppLink(null)).toBeNull();
  });

  it('knows every path the app and the website claim', () => {
    for (const path of APP_LINK_PATHS as string[]) {
      const sample = path.replace('/*', path.startsWith('/events') ? `/${UUID}` : '/token');
      expect(parseAppLink(`${WEB_URL}${sample}`)).not.toBeNull();
    }
  });
});
