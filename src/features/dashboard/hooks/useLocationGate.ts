import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Linking, Platform } from 'react-native';

import {
  currentPlace,
  LocationError,
  locationAccess,
  placeChanged,
  requestLocationAccess,
  type Place,
} from '../../../shared/location/deviceLocation';
import { userService } from '../../../services/api/user';
import { useUserStore } from '../../../store/useUserStore';

/**
 * Where discovery stands on location: it shows people near the user, so it
 * needs the device's position before any card.
 */
export type LocationGateStatus =
  | 'checking'
  | 'ask' // the system can still ask
  | 'blocked' // only Settings can allow it now
  | 'services_off' // location services (GPS) are off
  | 'unavailable' // allowed and on, but no position came
  | 'locating'
  | 'ready';

/**
 * Gets the device's position for discovery and keeps the user's saved
 * location up to date. Coming back to the app (e.g. from Settings) checks
 * again.
 */
export function useLocationGate() {
  const [status, setStatus] = useState<LocationGateStatus>('checking');
  const ready = useRef(false);

  const save = useCallback(async (place: Place) => {
    const { userData, setUserData } = useUserStore.getState();
    if (!placeChanged(userData, place)) return;
    await userService.updateProfile({
      latitude: place.latitude,
      longitude: place.longitude,
      ...(place.city ? { location_city: place.city } : {}),
      ...(place.country ? { location_country: place.country } : {}),
    });
    setUserData((prev) => ({
      ...prev,
      latitude: place.latitude,
      longitude: place.longitude,
      ...(place.city ? { locationCity: place.city } : {}),
      ...(place.country ? { locationCountry: place.country } : {}),
    }));
  }, []);

  const run = useCallback(
    async (ask: boolean) => {
      let access: Awaited<ReturnType<typeof locationAccess>>;
      try {
        access = ask ? await requestLocationAccess() : await locationAccess();
      } catch (err) {
        // A failed check must not leave the button doing nothing.
        console.warn('[location] checking access failed', err);
        access = 'ask';
      }
      if (access !== 'granted') {
        ready.current = false;
        setStatus(access);
        return;
      }
      if (!ready.current) setStatus('locating');
      try {
        await save(await currentPlace());
        ready.current = true;
        setStatus('ready');
      } catch (err) {
        // Once cards show, a later failed refresh keeps them: the saved
        // location still works.
        if (ready.current) return;
        if (err instanceof LocationError) {
          setStatus(err.reason);
        } else {
          // The position was read but not saved (offline): a saved location
          // still lets discovery work.
          const { userData } = useUserStore.getState();
          if (userData.latitude != null && userData.longitude != null) {
            ready.current = true;
            setStatus('ready');
          } else {
            setStatus('unavailable');
          }
        }
      }
    },
    [save]
  );

  useEffect(() => {
    void run(false);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void run(false);
    });
    return () => sub.remove();
  }, [run]);

  return {
    status,
    allow: () => run(true),
    retry: () => run(false),
    // A browser has no settings page to open: the gate says where to allow
    // it, and this checks again once the user has.
    openSettings: () => (Platform.OS === 'web' ? run(true) : Linking.openSettings()),
  };
}
