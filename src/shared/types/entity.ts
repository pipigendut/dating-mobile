import type { MasterItem } from './user';

/**
 * The signed-in user's own profile (OwnProfileResponse): what only they see,
 * email, birth date, coordinates, plan and balances included. Returned by
 * sign-in and sign-up, and by GET and PATCH /users/profile.
 */
export interface OwnProfile {
  id: string;
  entity_id: string;
  /** Absent for an account without one. */
  email?: string;
  /** Shown to its owner only: organizers invite by it (see shared/username). */
  username: string;
  /** When the username can be changed again; absent when it can be now. */
  username_next_change_at?: string;
  status: 'onboarding' | 'active' | 'banned';
  full_name: string;
  date_of_birth: string;
  age: number;
  bio: string;
  height_cm: number;
  gender?: MasterItem;
  relationship_type?: MasterItem;
  interested_genders: MasterItem[];
  interests: MasterItem[];
  languages: MasterItem[];
  photos: { id: string; url: string; is_main: boolean }[];
  main_photo?: string;
  location_city?: string;
  location_country?: string;
  latitude?: number;
  longitude?: number;
  verified_at?: string;
  /** False while hidden from Swipe (events only). */
  show_in_swipe: boolean;
  created_at: string;
  updated_at: string;
  /** Absent without a running subscription. */
  subscription?: {
    plan_id: string;
    plan_name?: string;
    started_at: string;
    expired_at: string;
    is_active: boolean;
  };
  consumables: { item_type: string; amount: number }[];
}

/**
 * Another user as the server shows them: never their email, date of birth or
 * coordinates. The age and the distance (whole km from the signed-in user's
 * saved location, null when either is unknown) are worked out on the server.
 */
export interface PublicProfile {
  id: string;
  entity_id: string;
  full_name: string;
  age: number;
  bio: string;
  height_cm: number;
  location_city?: string;
  location_country?: string;
  is_verified: boolean;
  distance_km: number | null;
  gender?: { id: string; name: string; icon: string };
  relationship_type?: { id: string; name: string; icon: string };
  interests?: { id: string; name: string; icon: string }[];
  languages?: { id: string; name: string; icon: string }[];
  photos?: { id: string; url: string; is_main: boolean }[];
  main_photo?: string;
}

export interface GroupResponse {
  id: string;
  entity_id: string;
  name: string;
  created_by: string;
  members?: PublicProfile[];
  main_photos?: string[];
}

export interface EntityResponse {
  id: string;
  type: 'user' | 'group';
  user?: PublicProfile;
  group?: GroupResponse;
}
