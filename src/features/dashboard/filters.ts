import { SwipeFilter } from '../../services/api/swipe';

// Slider bounds. A slider at its end means "no limit" on that side, so the
// top of each range reads as "80+" / "220+" and includes everyone beyond it.
export const AGE_MIN = 18;
export const AGE_MAX = 80;
export const HEIGHT_MIN = 100;
export const HEIGHT_MAX = 220;

export const DEFAULT_FILTERS = {
  distance: 50,
  // On: only people within distance. Off: those first, then the nearest
  // beyond it once they run out.
  showMeOnly: false,
  ageRange: [AGE_MIN, AGE_MAX],
  gender: [] as string[],
  heightRange: [HEIGHT_MIN, HEIGHT_MAX],
  lookingFor: [] as string[],
  interests: [] as string[],
  // Searching around another location needs the passport_mode plan feature.
  explorerMode: false,
  selectedLocation: { city: 'Jakarta', country: 'Indonesia' },
};

export type DeckFilters = typeof DEFAULT_FILTERS & { latitude?: number; longitude?: number };

/** Lower bound to send: none when the slider sits at its minimum. */
const lower = (value: number | undefined, min: number) => (value !== undefined && value > min ? value : undefined);
/** Upper bound to send: none when the slider sits at its maximum. */
const upper = (value: number | undefined, max: number) => (value !== undefined && value < max ? value : undefined);

/** The candidates query for the filters chosen in FilterModal. */
export function toSwipeFilter(
  f: Partial<DeckFilters> | undefined,
  swiperEntityId: string,
  entityType: 'user' | 'group',
): SwipeFilter {
  const explorer = !!f?.explorerMode && f?.latitude !== undefined && f?.longitude !== undefined;
  return {
    swiper_entity_id: swiperEntityId,
    entity_type: entityType,
    distance: f?.distance,
    strict_distance: !!f?.showMeOnly,
    min_age: lower(f?.ageRange?.[0], AGE_MIN),
    max_age: upper(f?.ageRange?.[1], AGE_MAX),
    min_height: lower(f?.heightRange?.[0], HEIGHT_MIN),
    max_height: upper(f?.heightRange?.[1], HEIGHT_MAX),
    genders: f?.gender,
    interests: f?.interests,
    relationship_types: f?.lookingFor,
    // Without explorer mode the server searches around the user's own location.
    latitude: explorer ? f!.latitude : undefined,
    longitude: explorer ? f!.longitude : undefined,
  };
}

/** "18-80+", "25-40", "Any" style labels for a range slider. */
export function rangeLabel([lo, hi]: number[], min: number, max: number, unit = ''): string {
  if (lo <= min && hi >= max) return 'Any';
  const top = hi >= max ? `${max}+` : `${hi}`;
  return `${lo}-${top}${unit}`;
}
