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
  return (profile.members ?? []).map((m: any, i: number) => {
    const photos = [...(m?.photos ?? [])]
      .sort((a: any, b: any) => (a?.sort_order ?? 0) - (b?.sort_order ?? 0))
      .map((p: any) => p?.url)
      .filter((u: unknown): u is string => typeof u === 'string' && u.length > 0);
    const name: string = m?.full_name ?? m?.fullName ?? '';
    return {
      id: String(m?.id ?? i),
      firstName: name.trim().split(/\s+/)[0] || `Member ${i + 1}`,
      age: typeof m?.age === 'number' && m.age > 0 ? m.age : undefined,
      photos,
    };
  });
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
