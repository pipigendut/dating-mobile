import { AGE_MAX, AGE_MIN, DEFAULT_FILTERS, HEIGHT_MAX, HEIGHT_MIN, rangeLabel, toSwipeFilter } from '../filters';

describe('toSwipeFilter', () => {
  it('sends no age or height limits for the default filters', () => {
    const q = toSwipeFilter(DEFAULT_FILTERS, 'e1', 'user');
    expect(q.min_age).toBeUndefined();
    expect(q.max_age).toBeUndefined();
    expect(q.min_height).toBeUndefined();
    expect(q.max_height).toBeUndefined();
  });

  it('sends only the sides that were moved off the slider ends', () => {
    const q = toSwipeFilter({ ...DEFAULT_FILTERS, ageRange: [25, AGE_MAX], heightRange: [HEIGHT_MIN, 180] }, 'e1', 'user');
    expect(q.min_age).toBe(25);
    expect(q.max_age).toBeUndefined();
    expect(q.min_height).toBeUndefined();
    expect(q.max_height).toBe(180);
  });

  it('maps "show me only within" to strict_distance', () => {
    expect(toSwipeFilter({ ...DEFAULT_FILTERS, showMeOnly: true }, 'e1', 'user').strict_distance).toBe(true);
    expect(toSwipeFilter(DEFAULT_FILTERS, 'e1', 'user').strict_distance).toBe(false);
  });

  it('sends a search center only in explorer mode', () => {
    const at = { ...DEFAULT_FILTERS, latitude: -6.9, longitude: 107.6 };
    expect(toSwipeFilter(at, 'e1', 'group').latitude).toBeUndefined();
    const q = toSwipeFilter({ ...at, explorerMode: true }, 'e1', 'group');
    expect([q.latitude, q.longitude, q.entity_type]).toEqual([-6.9, 107.6, 'group']);
  });
});

describe('rangeLabel', () => {
  it('reads the full range as Any and the top end as open', () => {
    expect(rangeLabel([AGE_MIN, AGE_MAX], AGE_MIN, AGE_MAX)).toBe('Any');
    expect(rangeLabel([25, AGE_MAX], AGE_MIN, AGE_MAX)).toBe('25-80+');
    expect(rangeLabel([150, 190], HEIGHT_MIN, HEIGHT_MAX, ' cm')).toBe('150-190 cm');
  });
});
