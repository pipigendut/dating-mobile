/** Edit Profile form state, the profile save (photo uploads included) and the field toggles. */
import { useState, useEffect } from 'react';
import { useNavigation } from '@react-navigation/native';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { userService, UpdateProfileRequest } from '../../../services/api/user';
import { uploadMedia, isLocalFile } from '../../../services/mediaUpload';
import { UserPhoto } from '../../../shared/types/user';
import { useUserStore } from '../../../store/useUserStore';
import { useToastStore } from '../../../store/useToastStore';
import { mapUserResponseToData } from '../../../utils/userMapper';
import { authErrorCode } from '../../../services/api/auth';
import { isValidUsername, normalizeUsername, usernameErrorMessage } from '../../../shared/username';

export function useEditProfileForm() {
  const navigation = useNavigation();
  const queryClient = useQueryClient();
  const { userData, setUserData } = useUserStore();
  const { showToast } = useToastStore();

  // Form State - Always use camelCase (Mapped by useUserStore)
  const [name, setName] = useState(userData.fullName || '');
  const [username, setUsername] = useState(userData.username || '');
  const [usernameError, setUsernameError] = useState<string>();
  // Changed in the last 30 days: locked until this date.
  const usernameLockedUntil =
    userData.usernameNextChangeAt && new Date(userData.usernameNextChangeAt) > new Date() ? userData.usernameNextChangeAt : undefined;
  const [bio, setBio] = useState(userData.bio || '');
  const [height, setHeight] = useState(userData.heightCm || 170);
  const [relationshipType, setRelationshipType] = useState<string[]>(
    userData.relationshipType ? [userData.relationshipType.id] : []
  );
  const [interestedIn, setInterestedIn] = useState<string[]>(
    userData.interestedGenders?.map(g => g.id) || []
  );
  const [languages, setLanguages] = useState<string[]>(userData.languages?.map(l => l.id) || []);
  const [interests, setInterests] = useState<string[]>(userData.interests?.map(i => i.id) || []);
  const [photos, setPhotos] = useState<UserPhoto[]>(userData.photos || []);
  const [mainPhotoIndex, setMainPhotoIndex] = useState(userData.photos?.findIndex(p => p.isMain) || 0);
  const [uploading, setUploading] = useState(false);

  // Sync state if userData changes
  useEffect(() => {
    if (userData) {
      setName(userData.fullName || '');
      setUsername(userData.username || '');
      setBio(userData.bio || '');
      setHeight(userData.heightCm || 170);
      setRelationshipType(userData.relationshipType ? [userData.relationshipType.id] : []);
      setInterestedIn(userData.interestedGenders?.map(g => g.id) || []);
      setLanguages(userData.languages?.map(l => l.id) || []);
      setInterests(userData.interests?.map(i => i.id) || []);
      setPhotos(userData.photos || []);
      const mainIdx = userData.photos?.findIndex(p => p.isMain);
      setMainPhotoIndex(mainIdx !== undefined && mainIdx !== -1 ? mainIdx : 0);
    }
  }, [userData]);

  const updateProfileMutation = useMutation({
    mutationFn: (data: UpdateProfileRequest) => userService.updateProfile(data),
    onSuccess: (updatedUser) => {
      const mapped = mapUserResponseToData(updatedUser);
      setUserData(mapped);
      queryClient.invalidateQueries({ queryKey: ['profile'] });
      showToast('Profile updated successfully', 'success');
      setUploading(false);
      navigation.goBack();
    },
    onError: (error: any) => {
      setUploading(false);
      // A refused username shows under its field; nothing was saved.
      const refused = usernameErrorMessage(
        authErrorCode(error),
        normalizeUsername(username),
        error?.response?.data?.errors?.next_change_at
      );
      if (refused) {
        setUsernameError(refused);
        showToast('Check your username', 'error');
        return;
      }
      showToast(error.message || 'Failed to update profile', 'error');
    },
  });

  const handleSave = async () => {
    if (interests.length < 3) {
      showToast('Pick at least 3 interests', 'info');
      return;
    }
    const newUsername = normalizeUsername(username);
    const usernameChanged = !usernameLockedUntil && newUsername !== userData.username;
    if (usernameChanged && !isValidUsername(newUsername)) {
      setUsernameError(usernameErrorMessage('username_invalid', newUsername));
      return;
    }
    try {
      setUploading(true);
      // Existing photos are referenced by id; new ones by the media id returned
      // from the upload flow.
      let formattedPhotos: { id?: string; media_id?: string; is_main: boolean }[] = [];

      for (let idx = 0; idx < photos.length; idx++) {
        const p = photos[idx];
        const isMain = idx === mainPhotoIndex;

        if (!isLocalFile(p.url)) {
          if (p.id) {
            formattedPhotos.push({ id: p.id, is_main: isMain });
          }
          continue;
        }

        try {
          const mediaId = await uploadMedia(p.url, { purpose: 'profile_photo' });
          formattedPhotos.push({ media_id: mediaId, is_main: isMain });
        } catch (uploadErr) {
          console.error('[EditProfile] Photo upload error:', uploadErr);
          setUploading(false);
          showToast('Failed to upload photo', 'error');
          return; // Stop update on failure
        }
      }

      const payload: UpdateProfileRequest = {
        full_name: name,
        ...(usernameChanged && { username: newUsername }),
        bio: bio,
        height_cm: height,
        interests: interests,
        relationship_type: relationshipType.length > 0 ? relationshipType[0] : undefined,
        languages: languages,
        interested_in: interestedIn.join(','),
        photos: formattedPhotos,
      };

      updateProfileMutation.mutate(payload);
    } catch (error) {
      console.error('Save error:', error);
      setUploading(false);
      showToast('Failed to save profile', 'error');
    }
  };

  const removePhoto = (index: number) => {
    const newPhotos = photos.filter((_, i) => i !== index);
    setPhotos(newPhotos);
    if (mainPhotoIndex === index) {
      setMainPhotoIndex(0);
    } else if (mainPhotoIndex > index) {
      setMainPhotoIndex(mainPhotoIndex - 1);
    }
  };

  const toggleRelationshipType = (id: string) => {
    setRelationshipType([id]);
  };

  const toggleInterestedIn = (value: string) => {
    if (interestedIn.includes(value)) {
      setInterestedIn(interestedIn.filter((v) => v !== value));
    } else {
      setInterestedIn([...interestedIn, value]);
    }
  };


  const toggleLanguage = (id: string) => {
    if (languages.includes(id)) {
      setLanguages(languages.filter(l => l !== id));
    } else {
      setLanguages([...languages, id]);
    }
  };

  const toggleInterest = (id: string) => {
    if (interests.includes(id)) {
      setInterests(interests.filter(i => i !== id));
    } else {
      if (interests.length < 5) {
        setInterests([...interests, id]);
      } else {
        showToast('Maximum 5 interests allowed', 'info');
      }
    }
  };

  const isSaving = updateProfileMutation.isPending || uploading;

  return {
    userData,
    name,
    setName,
    username,
    setUsername,
    usernameError,
    setUsernameError,
    usernameLockedUntil,
    bio,
    setBio,
    height,
    setHeight,
    relationshipType,
    interestedIn,
    languages,
    interests,
    photos,
    setPhotos,
    mainPhotoIndex,
    setMainPhotoIndex,
    setUploading,
    handleSave,
    removePhoto,
    toggleRelationshipType,
    toggleInterestedIn,
    toggleLanguage,
    toggleInterest,
    isSaving,
  };
}
