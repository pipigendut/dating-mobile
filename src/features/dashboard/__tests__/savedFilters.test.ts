import { normalizeFilters } from '../savedFilters';
import { AGE_MAX, AGE_MIN, DEFAULT_FILTERS, HEIGHT_MAX, HEIGHT_MIN } from '../filters';

jest.mock('../../../lib/storage', () => ({ storage: { getItem: jest.fn(), setItem: jest.fn() } }));

const chosen = {
  ...DEFAULT_FILTERS,
  distance: 20,
  showMeOnly: true,
  ageRange: [25, 35],
  heightRange: [160, 190],
  gender: ['g-1'],
  lookingFor: ['r-1'],
  interests: ['i-1', 'i-2'],
  explorerMode: true,
  selectedLocation: { city: 'Bali', country: 'Indonesia' },
  latitude: -8.65,
  longitude: 115.21,
};

describe('normalizeFilters', () => {
  it('keeps what the user chose', () => {
    expect(normalizeFilters(JSON.parse(JSON.stringify(chosen)), true)).toEqual(chosen);
  });

  it('gives the defaults for nothing saved, or something unreadable', () => {
    expect(normalizeFilters(null, true)).toEqual(DEFAULT_FILTERS);
    expect(normalizeFilters('nonsense', true)).toEqual(DEFAULT_FILTERS);
  });

  it('turns Explorer Mode off without a plan that has it, keeping the place', () => {
    const f = normalizeFilters(chosen, false);
    expect(f.explorerMode).toBe(false);
    expect(f.selectedLocation).toEqual({ city: 'Bali', country: 'Indonesia' });
    expect(f.latitude).toBe(-8.65);
  });

  it('needs coordinates for Explorer Mode', () => {
    expect(normalizeFilters({ explorerMode: true }, true).explorerMode).toBe(false);
  });

  it('fixes fields from another version or out of range', () => {
    const f = normalizeFilters({ ageRange: [10, 200], heightRange: 'tall', gender: [1, 2], distance: -5 }, true);
    expect(f.ageRange).toEqual([AGE_MIN, AGE_MAX]);
    expect(f.heightRange).toEqual([HEIGHT_MIN, HEIGHT_MAX]);
    expect(f.gender).toEqual([]);
    expect(f.distance).toBe(DEFAULT_FILTERS.distance);
    expect(normalizeFilters({ ageRange: [40, 30] }, true).ageRange).toEqual([40, 40]);
  });
});
