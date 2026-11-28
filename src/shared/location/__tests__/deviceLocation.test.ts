import * as Location from 'expo-location';
import { locationAccess, placeChanged, requestLocationAccess } from '../deviceLocation';

jest.mock('expo-location', () => ({
  getForegroundPermissionsAsync: jest.fn(),
  requestForegroundPermissionsAsync: jest.fn(),
}));

const perm = (status: string, canAskAgain: boolean) => ({ status, canAskAgain }) as any;

describe('location access', () => {
  it('is granted, can still be asked, or blocked', async () => {
    (Location.getForegroundPermissionsAsync as jest.Mock).mockResolvedValueOnce(perm('granted', true));
    expect(await locationAccess()).toBe('granted');
    (Location.getForegroundPermissionsAsync as jest.Mock).mockResolvedValueOnce(perm('undetermined', true));
    expect(await locationAccess()).toBe('ask');
    (Location.requestForegroundPermissionsAsync as jest.Mock).mockResolvedValueOnce(perm('denied', false));
    expect(await requestLocationAccess()).toBe('blocked');
  });
});

describe('placeChanged', () => {
  const jakarta = { latitude: -6.2, longitude: 106.8166, city: 'Jakarta', country: 'Indonesia' };

  it('saves a first location', () => {
    expect(placeChanged({}, jakarta)).toBe(true);
  });

  it('skips small moves in the same city', () => {
    const saved = { latitude: -6.2, longitude: 106.8166, locationCity: 'Jakarta' };
    expect(placeChanged(saved, { ...jakarta, latitude: -6.2003 })).toBe(false); // ~33 m
  });

  it('saves a move of a kilometre or more, or a new city', () => {
    const saved = { latitude: -6.2, longitude: 106.8166, locationCity: 'Jakarta' };
    expect(placeChanged(saved, { ...jakarta, latitude: -6.215 })).toBe(true); // ~1.7 km
    expect(placeChanged(saved, { ...jakarta, city: 'Depok' })).toBe(true);
  });

  it('does not count an unnamed place as a new city', () => {
    const saved = { latitude: -6.2, longitude: 106.8166, locationCity: 'Jakarta' };
    expect(placeChanged(saved, { ...jakarta, city: '' })).toBe(false);
  });
});
