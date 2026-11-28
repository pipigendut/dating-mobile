import { Profile } from '../../../shared/types/profile';

/** A member of a group as the card shows them. */
export interface GroupMember {
  id: string;
  firstName: string;
  age?: number;
  /** Photo URLs, in the member's order. */
  photos: string[];
}

/** The members of a group profile, from the server's member objects. */
export function membersOf(profile: Profile): GroupMember[] {
  return (profile.members ?? []).map((m, i) => ({
    id: m.id,
    firstName: m.full_name.trim().split(/\s+/)[0] || `Member ${i + 1}`,
    age: m.age > 0 ? m.age : undefined,
    // In the order the server sends them, main photo first.
    photos: m.photos?.map((p) => p.url).filter((u) => u.length > 0) ?? [],
  }));
}

/** The chips on a group's card: that it is a double date, then who is in it. */
export function groupFacts(profile: Profile): { key: string; label: string }[] {
  const facts = [{ key: 'kind', label: 'Double date' }];
  for (const m of membersOf(profile).slice(0, 4)) {
    facts.push({ key: `member-${m.id}`, label: m.age ? `${m.firstName}, ${m.age}` : m.firstName });
  }
  return facts;
}

/** "5 km away" for a group (it has no city of its own). */
export function placeOfGroup(profile: Profile): string {
  const distance = profile.location?.distance;
  if (typeof distance !== 'number' || !Number.isFinite(distance)) return '';
  return distance < 1 ? 'Less than 1 km away' : `${Math.round(distance)} km away`;
}
