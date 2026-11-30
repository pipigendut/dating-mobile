import { storage } from '../../lib/storage';
import { AGE_MAX, AGE_MIN, DEFAULT_FILTERS, HEIGHT_MAX, HEIGHT_MIN, type DeckFilters } from './filters';

/**
 * Discover's filters stay as the user set them: kept on this device, one set
 * per account, until they change them (Reset goes back to the defaults).
 */
const keyFor = (userId: string) => `swipe_filters.${userId}`;

const isStringList = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === 'string');

/** A [low, high] range inside [min, max], or the full range. */
function range(v: unknown, min: number, max: number): number[] {
  if (!Array.isArray(v) || v.length !== 2 || !v.every((x) => typeof x === 'number' && Number.isFinite(x))) return [min, max];
  const lo = Math.max(min, Math.min(v[0], max));
  const hi = Math.max(lo, Math.min(v[1], max));
  return [lo, hi];
}

/**
 * Saved filters, checked field by field: anything missing, from an older
 * version or out of range falls back to its default. Explorer Mode needs a
 * plan with it (`canExplore`); its place is kept for when it comes back.
 */
export function normalizeFilters(saved: unknown, canExplore: boolean): DeckFilters {
  const s = (saved && typeof saved === 'object' ? saved : {}) as Record<string, unknown>;
  const place = s.selectedLocation as { city?: unknown; country?: unknown } | undefined;
  const hasCoords = typeof s.latitude === 'number' && typeof s.longitude === 'number';
  return {
    ...DEFAULT_FILTERS,
    distance: typeof s.distance === 'number' && s.distance > 0 ? s.distance : DEFAULT_FILTERS.distance,
    showMeOnly: s.showMeOnly === true,
    ageRange: range(s.ageRange, AGE_MIN, AGE_MAX),
    heightRange: range(s.heightRange, HEIGHT_MIN, HEIGHT_MAX),
    gender: isStringList(s.gender) ? s.gender : [],
    lookingFor: isStringList(s.lookingFor) ? s.lookingFor : [],
    interests: isStringList(s.interests) ? s.interests : [],
    explorerMode: canExplore && s.explorerMode === true && hasCoords,
    selectedLocation:
      place && typeof place.city === 'string'
        ? { city: place.city, country: typeof place.country === 'string' ? place.country : '' }
        : DEFAULT_FILTERS.selectedLocation,
    ...(hasCoords ? { latitude: s.latitude as number, longitude: s.longitude as number } : {}),
  };
}

/** The account's saved filters on this device, or the defaults. */
export async function loadFilters(userId: string, canExplore: boolean): Promise<DeckFilters> {
  try {
    const raw = await storage.getItem(keyFor(userId));
    return normalizeFilters(raw ? JSON.parse(raw) : null, canExplore);
  } catch (err) {
    console.warn('[savedFilters] reading failed', err);
    return normalizeFilters(null, canExplore);
  }
}

export async function saveFilters(userId: string, filters: DeckFilters): Promise<void> {
  try {
    await storage.setItem(keyFor(userId), JSON.stringify(filters));
  } catch (err) {
    console.warn('[savedFilters] saving failed', err);
  }
}
