/** The user's own card as a Profile, the way others open it (for the profile preview). */
import { useMemo } from 'react';
import { UserData } from '../../../shared/types/user';
import { DEFAULT_IMAGES } from '../../../shared/constants/images';
import { Profile } from '../../../shared/types/profile';

export function useOwnProfile(userData: UserData) {
  /** The user's own card the way others open it. */
  return useMemo<Profile>(() => {
    const photos = [...(userData.photos ?? [])]
      .sort((a, b) => Number(b.isMain) - Number(a.isMain))
      .map((p) => p.url);
    return {
      id: userData.entityId || userData.id || '',
      userId: userData.id,
      name: userData.fullName || '',
      age: userData.age || 0,
      // The distance to yourself means nothing; a non-finite one is left out.
      location: { city: userData.locationCity || '', country: userData.locationCountry || '', distance: NaN },
      height: userData.heightCm || 0,
      bio: userData.bio || '',
      interests: userData.interests?.map((i) => `${i.icon ?? ''} ${i.name}`.trim()) ?? [],
      photos: photos.length > 0 ? photos : [DEFAULT_IMAGES.USER_AVATAR],
      verifiedAt: userData.verifiedAt || '',
      verified: !!userData.verifiedAt,
      languages: userData.languages?.map((l) => l.name) ?? [],
      lookingFor: userData.relationshipType?.name ? [userData.relationshipType.name] : [],
      gender: (userData.gender?.name?.toLowerCase() ?? 'other') as Profile['gender'],
      type: 'user',
    };
  }, [userData]);
}
