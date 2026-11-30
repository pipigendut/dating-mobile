export interface MasterItem {
  id: string;
  name: string;
  icon: string;
  description?: string;
}

export interface UserPhoto {
  id?: string;
  url: string;
  isMain: boolean;
}

export interface UserSubscription {
  planId: string;
  planName?: string;
  startedAt: string;
  expiredAt: string;
  isActive: boolean;
}

export interface UserConsumable {
  itemType: string;
  amount: number;
}

export interface UserData {
  id?: string;
  entityId?: string;
  email?: string;
  /** Shown to its owner only: organizers invite by it. */
  username?: string;
  /** When the username can be changed again; absent when it can be now. */
  usernameNextChangeAt?: string;
  fullName?: string;
  dateOfBirth?: string;
  age?: number;
  gender?: MasterItem;
  heightCm?: number;
  bio?: string;
  photos?: UserPhoto[];
  interestedGenders?: MasterItem[];
  interests?: MasterItem[];
  languages?: MasterItem[];
  relationshipType?: MasterItem;
  locationCity?: string;
  locationCountry?: string;
  latitude?: number;
  longitude?: number;
  verifiedAt?: string;
  /** False while hidden from Swipe (here for events only); see Settings. */
  showInSwipe?: boolean;
  createdAt?: string;
  updatedAt?: string;
  subscription?: UserSubscription;
  consumables?: UserConsumable[];

  // Sign-up in progress (onboarding)
  authMethod?: 'email' | 'google' | 'apple';
  password?: string;
  /** From a Google or Apple sign-in with no account yet; finishes the sign-up. */
  signupToken?: string;
  /** Proves the email of an email sign-up (from its code). */
  emailToken?: string;
  /** Picked Events on the onboarding step that asks what they're here for. */
  usesEvents?: boolean;
  status?: string;
}
