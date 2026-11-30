import { UserData } from '../shared/types/user';
import { Profile } from '../shared/types/profile';
import { EntityResponse, OwnProfile, PublicProfile } from '../shared/types/entity';
import { DEFAULT_IMAGES } from '../shared/constants/images';

// ─── Mappers ──────────────────────────────────────────────────────────────────

/** Maps the signed-in user's own profile (snake_case) to UserData (camelCase). */
export const mapUserResponseToData = (data: OwnProfile): UserData => ({
  id: data.id,
  entityId: data.entity_id,
  email: data.email,
  username: data.username,
  usernameNextChangeAt: data.username_next_change_at,
  status: data.status,
  fullName: data.full_name,
  dateOfBirth: data.date_of_birth,
  age: data.age,
  bio: data.bio,
  heightCm: data.height_cm,
  gender: data.gender,
  relationshipType: data.relationship_type,
  interestedGenders: data.interested_genders,
  interests: data.interests,
  languages: data.languages,
  photos: data.photos.map((p) => ({ id: p.id, url: p.url, isMain: p.is_main })),
  locationCity: data.location_city,
  locationCountry: data.location_country,
  latitude: data.latitude,
  longitude: data.longitude,
  createdAt: data.created_at,
  updatedAt: data.updated_at,
  verifiedAt: data.verified_at,
  showInSwipe: data.show_in_swipe,
  subscription: data.subscription && {
    planId: data.subscription.plan_id,
    planName: data.subscription.plan_name,
    startedAt: data.subscription.started_at,
    expiredAt: data.subscription.expired_at,
    isActive: data.subscription.is_active,
  },
  consumables: data.consumables.map((c) => ({ itemType: c.item_type, amount: c.amount })),
});

/** Profile.gender from the gender's name: the card's icon and pronoun. */
function genderOf(p: PublicProfile): Profile['gender'] {
  const name = p.gender?.name.toLowerCase();
  return name === 'male' || name === 'female' ? name : 'other';
}

/**
 * Maps another user to the Profile the cards show. Age and distance come from
 * the server, which never sends another user's coordinates or birthday. id is
 * the entity the card is for (the user's own entity unless given).
 */
export function mapPublicProfile(u: PublicProfile, id: string = u.entity_id): Profile {
  const photos = u.photos?.length ? u.photos.map((p) => p.url) : [DEFAULT_IMAGES.USER_AVATAR];
  return {
    id,
    userId: u.id,
    name: u.full_name,
    age: u.age,
    location: {
      city: u.location_city ?? '',
      country: u.location_country ?? '',
      distance: u.distance_km,
    },
    height: u.height_cm,
    bio: u.bio,
    interests: u.interests?.map((i) => `${i.icon} ${i.name}`.trim()) ?? [],
    photos,
    verified: u.is_verified,
    isPlusMember: false,
    languages: u.languages?.map((l) => l.name) ?? [],
    lookingFor: u.relationship_type ? [u.relationship_type.name] : [],
    gender: genderOf(u),
    mainPhoto: u.main_photo ?? photos[0],
    type: 'user',
  };
}

/**
 * Maps an EntityResponse (swipe candidates, likes, matches) to the Profile
 * the cards show: a user, or a group of users.
 */
export const mapEntityToProfile = (entity: EntityResponse): Profile | null => {
  if (entity.type === 'group' && entity.group) {
    const g = entity.group;
    const members = g.members ?? [];
    const photos = members.flatMap((m) => m.photos?.map((p) => p.url) ?? []);
    return {
      id: entity.id,
      name: g.name,
      age: 0,
      location: { city: 'Group', country: '', distance: members[0]?.distance_km ?? null },
      height: 0,
      bio: members.map((m) => m.full_name).join(' & ') || 'Double Date Group',
      interests: [],
      photos: photos.length > 0 ? photos : [DEFAULT_IMAGES.USER_AVATAR],
      verified: false,
      isPlusMember: false,
      languages: [],
      lookingFor: ['Double Date'],
      gender: 'other',
      type: 'group',
      members,
    };
  }
  return entity.user ? mapPublicProfile(entity.user, entity.id) : null;
};
