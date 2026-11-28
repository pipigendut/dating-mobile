import { UserData } from '../shared/types/user';
import { Profile } from '../shared/types/profile';
import { DEFAULT_IMAGES } from '../shared/constants/images';

// ─── Helpers ─────────────────────────────────────────────────────────────────

/**
 * Sorts photos by sort_order and extracts their URLs.
 */
function extractPhotoUrls(photos: any[]): string[] {
  return [...photos]
    .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0))
    .map((p) => p.url);
}

// ─── Mappers ──────────────────────────────────────────────────────────────────

/**
 * Maps the signed-in user's own profile (snake_case) to UserData (camelCase).
 */
export const mapUserResponseToData = (data: any): UserData => {
  if (!data) return {} as UserData;

  const mapped: Partial<UserData> = {};

  if (data.id !== undefined) mapped.id = data.id;
  if (data.entity_id !== undefined) mapped.entityId = data.entity_id;
  if (data.email !== undefined) mapped.email = data.email;
  if (data.status !== undefined) mapped.status = data.status;
  if (data.full_name !== undefined) mapped.fullName = data.full_name;
  if (data.date_of_birth !== undefined) mapped.dateOfBirth = data.date_of_birth;
  if (data.age !== undefined) mapped.age = data.age;
  if (data.bio !== undefined) mapped.bio = data.bio;
  if (data.height_cm !== undefined) mapped.heightCm = data.height_cm;
  if (data.gender !== undefined) mapped.gender = data.gender;
  if (data.relationship_type !== undefined) mapped.relationshipType = data.relationship_type;
  if (data.interested_genders !== undefined) mapped.interestedGenders = data.interested_genders;
  if (data.interests !== undefined) mapped.interests = data.interests;
  if (data.languages !== undefined) mapped.languages = data.languages;

  if (data.photos !== undefined) {
    mapped.photos = data.photos?.map((p: any) => ({
      id: p.id,
      url: p.url,
      isMain: p.is_main,
    }));
  }

  if (data.location_city !== undefined) mapped.locationCity = data.location_city;
  if (data.location_country !== undefined) mapped.locationCountry = data.location_country;
  if (data.latitude !== undefined) mapped.latitude = data.latitude;
  if (data.longitude !== undefined) mapped.longitude = data.longitude;

  if (data.created_at !== undefined) mapped.createdAt = data.created_at;
  if (data.updated_at !== undefined) mapped.updatedAt = data.updated_at;
  if (data.verified_at !== undefined) mapped.verifiedAt = data.verified_at;

  if (data.subscription_plan !== undefined) {
    mapped.subscriptionPlan = data.subscription_plan;
  }

  if (data.subscription !== undefined) {
    if (data.subscription === null) {
      mapped.subscription = undefined;
    } else {
      mapped.subscription = {
        planId: data.subscription.plan_id,
        planName: data.subscription.plan_name,
        startedAt: data.subscription.started_at,
        expiredAt: data.subscription.expired_at,
        isActive: data.subscription.is_active,
      };
    }
  }

  if (data.consumables !== undefined) {
    mapped.consumables = data.consumables?.map((c: any) => ({
      itemType: c.item_type,
      amount: c.amount,
    }));
  }

  if (data.auth_method !== undefined) {
    mapped.authMethod = data.auth_method;
  }

  return mapped;
};

/** The server's distance in whole km, or null when it is unknown. */
function distanceOf(user: any): number | null {
  return typeof user?.distance_km === 'number' ? user.distance_km : null;
}

/**
 * Maps a backend EntityResponse (from swipe/candidates, swipe/likes, etc.)
 * to the local Profile interface used by UI components. Age and distance come
 * from the server, which never sends another user's coordinates or birthday.
 */
export const mapEntityToProfile = (entity: any): Profile | null => {
  if (!entity) return null;

  // ── Group entity ──────────────────────────────────────────────────────────
  if (entity.type === 'group' && entity.group) {
    const g = entity.group;
    const firstMember = g.members?.[0];

    const photos: string[] = g.members?.flatMap((m: any) =>
      m.photos?.length > 0 ? extractPhotoUrls(m.photos) : []
    ) ?? [];

    return {
      id: entity.id,
      name: g.name,
      age: 0,
      location: {
        city: 'Group',
        country: '',
        distance: distanceOf(firstMember),
      },
      height: 0,
      bio: g.members?.map((m: any) => m.full_name).join(' & ') || 'Double Date Group',
      interests: [],
      photos: photos.length > 0 ? photos : [DEFAULT_IMAGES.USER_AVATAR],
      verified: false,
      isPlusMember: false,
      languages: [],
      lookingFor: ['Double Date'],
      gender: 'other',
      type: 'group',
      members: g.members ?? [],
    };
  }

  // ── Solo user entity ──────────────────────────────────────────────────────
  // An entity carries its user; a group's member is a user object itself.
  const u = entity.user ?? entity;
  if (!u?.id) return null;

  const photos = u.photos?.length > 0
    ? extractPhotoUrls(u.photos)
    : [DEFAULT_IMAGES.USER_AVATAR];

  return {
    id: entity.id,
    userId: u.id,
    name: u.full_name,
    age: u.age ?? 0,
    location: {
      city: u.location_city ?? '',
      country: u.location_country ?? '',
      distance: distanceOf(u),
    },
    height: u.height_cm ?? 0,
    bio: u.bio ?? '',
    interests: u.interests?.map((i: any) => `${i.icon ?? ''} ${i.name}`.trim()) ?? [],
    photos,
    verified: !!u.is_verified,
    isPlusMember: false,
    languages: u.languages?.map((l: any) => l.name) ?? [],
    lookingFor: u.relationship_type?.name ? [u.relationship_type.name] : [],
    gender: u.gender?.name?.toLowerCase() ?? 'other',
    mainPhoto: u.main_photo ?? photos[0],
    type: 'user',
  };
};
