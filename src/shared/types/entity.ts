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
