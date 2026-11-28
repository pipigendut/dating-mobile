import type { PublicProfile } from './entity';

export interface ProfileLocation {
  city: string;
  country: string;
  /** Whole km from the signed-in user, from the server; null when unknown. */
  distance: number | null;
}

export interface Profile {
  id: string;
  name: string;
  age: number;
  location: ProfileLocation;
  height: number;
  bio: string;
  interests: string[];
  photos: string[];
  isPlusMember?: boolean;
  languages?: string[];
  lookingFor?: string[];
  gender: 'male' | 'female' | 'other';
  type?: 'user' | 'group';
  /** A group's members. */
  members?: PublicProfile[];
  mainPhoto?: string;
  relationshipType?: string;
  userId?: string;
  verified?: boolean;
}
