import { Profile } from '../../../shared/types/profile';

export const MAX_CHIPS = 5;

export type FactKind = 'looking' | 'height' | 'languages' | 'interest';
export interface Fact {
  key: string;
  kind: FactKind;
  label: string;
}

/** The facts worth a glance on a card, as chips: what they look for first. */
export function factsFor(profile: Profile): Fact[] {
  const facts: Fact[] = [];
  const looking = profile.relationshipType || profile.lookingFor?.[0];
  if (looking) facts.push({ key: 'looking', kind: 'looking', label: looking });
  if (profile.height > 0) facts.push({ key: 'height', kind: 'height', label: `${profile.height} cm` });
  if (profile.languages?.length) {
    facts.push({ key: 'languages', kind: 'languages', label: profile.languages.slice(0, 2).join(', ') });
  }
  for (const interest of profile.interests ?? []) {
    if (facts.length >= MAX_CHIPS) break;
    facts.push({ key: `interest-${interest}`, kind: 'interest', label: interest });
  }
  return facts.slice(0, MAX_CHIPS);
}

/** "3 km away · Jakarta", leaving out what is unknown. */
export function placeOf(profile: Profile): string {
  const { distance, city, country } = profile.location ?? ({} as Partial<Profile['location']>);
  const away =
    typeof distance === 'number' && Number.isFinite(distance)
      ? distance < 1
        ? 'Less than 1 km away'
        : `${Math.round(distance)} km away`
      : '';
  return [away, city || country].filter(Boolean).join(' · ');
}
