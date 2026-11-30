import * as Location from 'expo-location';
import { getDistance } from 'geolib';
import { Platform } from 'react-native';

import { browserAccess, browserEnv, BrowserPositionError, readPosition, requestBrowserAccess } from './browserLocation';

// The web app and the installed PWA read the browser's Geolocation API
// directly (see browserLocation); the apps use expo-location.
const onWeb = Platform.OS === 'web';

/**
 * Whether the app may read the device's location: granted; not yet (the
 * system can still ask); or blocked (the user said no and the system won't
 * ask again, so only Settings can change it).
 */
export type LocationAccess = 'granted' | 'ask' | 'blocked';

const toAccess = (r: Location.LocationPermissionResponse): LocationAccess =>
  r.status === 'granted' ? 'granted' : r.canAskAgain ? 'ask' : 'blocked';

export async function locationAccess(): Promise<LocationAccess> {
  if (onWeb) return browserAccess(browserEnv());
  return toAccess(await Location.getForegroundPermissionsAsync());
}

/** Shows the system prompt (when it still can) and returns the result. */
export async function requestLocationAccess(): Promise<LocationAccess> {
  if (onWeb) return requestBrowserAccess(browserEnv());
  return toAccess(await Location.requestForegroundPermissionsAsync());
}

export interface Place {
  latitude: number;
  longitude: number;
  city: string;
  country: string;
}

/** Why the position could not be read, for the message shown. */
export class LocationError extends Error {
  constructor(public readonly reason: 'blocked' | 'services_off' | 'unavailable') {
    super(reason);
  }
}

/** The device's position and the city and country it is in. */
export async function currentPlace(): Promise<Place> {
  if (onWeb) {
    let coords: GeolocationCoordinates;
    try {
      coords = await readPosition(browserEnv());
    } catch (err) {
      throw new LocationError(err instanceof BrowserPositionError ? err.reason : 'unavailable');
    }
    const { city, country } = await nameOf(coords.latitude, coords.longitude);
    return { latitude: coords.latitude, longitude: coords.longitude, city, country };
  }
  if (!(await Location.hasServicesEnabledAsync())) {
    throw new LocationError('services_off');
  }
  let position: Location.LocationObject;
  try {
    position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
  } catch {
    // Indoors, GPS warming up, or a simulator without a location.
    throw new LocationError('unavailable');
  }
  const { latitude, longitude } = position.coords;
  const { city, country } = await nameOf(latitude, longitude);
  return { latitude, longitude, city, country };
}

/**
 * The city and country at a position: the system's geocoder first, a public
 * one when it has no answer (or on the web, which has none). Empty when
 * neither knows; the position alone is still enough to find people nearby.
 */
async function nameOf(latitude: number, longitude: number): Promise<{ city: string; country: string }> {
  if (Platform.OS !== 'web') {
    try {
      const [place] = await Location.reverseGeocodeAsync({ latitude, longitude });
      const city = place?.city || place?.subregion || place?.district || '';
      if (city && place?.country) return { city, country: place.country };
    } catch {
      // Try the public geocoder below.
    }
  }
  try {
    const res = await fetch(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`
    );
    const data = await res.json();
    return { city: data.city || data.locality || data.principalSubdivision || '', country: data.countryName || '' };
  } catch {
    return { city: '', country: '' };
  }
}

/** Moves shorter than this don't need saving: discovery is by kilometres. */
export const SAVE_AFTER_METERS = 1000;

/** Whether a new position is worth sending to the server. */
export function placeChanged(
  saved: { latitude?: number; longitude?: number; locationCity?: string },
  now: Place
): boolean {
  if (saved.latitude == null || saved.longitude == null) return true;
  if (now.city && now.city !== saved.locationCity) return true;
  return getDistance({ latitude: saved.latitude, longitude: saved.longitude }, now) >= SAVE_AFTER_METERS;
}
