/** Loads the chat partner's profile on demand and shows it in the expanded profile modal. */
import { useState } from 'react';
import { entityApi } from '../../../services/api/entity';
import { Profile } from '../../../shared/types/profile';
import { mapEntityToProfile } from '../../../utils/userMapper';
import { showAlert } from '../../../shared/alert/showAlert';

export function useParticipantProfile(participantId: string | undefined, isBlocked: boolean) {
  const [selectedProfile, setSelectedProfile] = useState<Profile | null>(null);
  const [isProfileVisible, setIsProfileVisible] = useState(false);
  const [, setIsLoadingProfile] = useState(false);

  const handleViewProfile = async () => {
    if (!participantId) return;
    if (isBlocked) {
      showAlert('Profile unavailable', 'This profile is hidden because of a block.');
      return;
    }
    setIsLoadingProfile(true);
    try {
      const entity = await entityApi.getEntity(participantId);
      const profile = mapEntityToProfile(entity);

      if (!profile) {
        throw new Error('Invalid entity data');
      }

      setSelectedProfile(profile);
      setIsProfileVisible(true);
    } catch (err) {
      console.error('Failed to fetch profile:', err);
      showAlert('Error', 'Could not load profile details');
    } finally {
      setIsLoadingProfile(false);
    }
  };

  return { selectedProfile, isProfileVisible, setIsProfileVisible, handleViewProfile };
}
