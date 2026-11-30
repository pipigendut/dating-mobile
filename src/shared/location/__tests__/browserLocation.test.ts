import { browserAccess, BrowserEnv, BrowserPositionError, readPosition, requestBrowserAccess } from '../browserLocation';

const PERMISSION_DENIED = 1;
const POSITION_UNAVAILABLE = 2;
const TIMEOUT = 3;

const coords = { latitude: -6.2, longitude: 106.8166 } as GeolocationCoordinates;

/** A browser whose position request answers with `outcome`. */
function env(outcome: 'ok' | number, state?: PermissionState | 'throws', secure = true): BrowserEnv & { asked: () => number } {
  let asked = 0;
  const geolocation = {
    getCurrentPosition: (ok: PositionCallback, fail: PositionErrorCallback) => {
      asked++;
      if (outcome === 'ok') ok({ coords, timestamp: Date.now() } as GeolocationPosition);
      else fail({ code: outcome, PERMISSION_DENIED, POSITION_UNAVAILABLE, TIMEOUT, message: '' } as GeolocationPositionError);
    },
  } as unknown as Geolocation;
  const permissions =
    state === undefined
      ? undefined
      : {
          query: async () => {
            if (state === 'throws') throw new TypeError('geolocation is not a valid permission name');
            return { state } as PermissionStatus;
          },
        };
  return { geolocation, permissions, isSecureContext: secure, asked: () => asked };
}

describe('browserAccess', () => {
  it('reads the Permissions API without asking', async () => {
    expect(await browserAccess(env('ok', 'granted'))).toBe('granted');
    expect(await browserAccess(env('ok', 'prompt'))).toBe('ask');
    expect(await browserAccess(env('ok', 'denied'))).toBe('blocked');
  });

  it('is "ask" where the Permissions API is missing or throws (older iOS, installed web apps)', async () => {
    expect(await browserAccess(env('ok'))).toBe('ask');
    expect(await browserAccess(env('ok', 'throws'))).toBe('ask');
  });
});

describe('requestBrowserAccess', () => {
  it('asks by reading the position', async () => {
    const browser = env('ok', 'prompt');
    expect(await requestBrowserAccess(browser)).toBe('granted');
    expect(browser.asked()).toBe(1);
  });

  it('is blocked when the user, or Safari with Location Services off, says no', async () => {
    expect(await requestBrowserAccess(env(PERMISSION_DENIED))).toBe('blocked');
  });

  it('lets reading the position again tell why none came', async () => {
    expect(await requestBrowserAccess(env(TIMEOUT))).toBe('granted');
    expect(await requestBrowserAccess(env(POSITION_UNAVAILABLE))).toBe('granted');
  });
});

describe('readPosition', () => {
  const reason = (p: Promise<unknown>) => p.then(() => 'ok', (e: BrowserPositionError) => e.reason);

  it('gives the coordinates, or why there are none', async () => {
    expect(await readPosition(env('ok'))).toBe(coords);
    expect(await reason(readPosition(env(PERMISSION_DENIED)))).toBe('blocked');
    expect(await reason(readPosition(env(TIMEOUT)))).toBe('unavailable');
  });

  it('is unavailable over plain http or without Geolocation', async () => {
    const insecure = env('ok', 'granted', false);
    expect(await reason(readPosition(insecure))).toBe('services_off');
    expect(insecure.asked()).toBe(0);
    expect(await reason(readPosition({ isSecureContext: true }))).toBe('services_off');
  });
});
