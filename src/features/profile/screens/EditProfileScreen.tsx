import React, { useState, useEffect } from 'react';
import { View, Text, Image, StyleSheet, TouchableOpacity, ScrollView, TextInput, ActivityIndicator } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Camera, X, Star, ChevronLeft, Lock, Check } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import Slider from '@react-native-community/slider';

import { userService, UpdateProfileRequest } from '../../../services/api/user';
import { uploadMedia, isLocalFile } from '../../../services/mediaUpload';
import { MasterItem, UserPhoto } from '../../../shared/types/user';
import { useMasterStore } from '../../../store/useMasterStore';
import { useUserStore } from '../../../store/useUserStore';
import { useToastStore } from '../../../store/useToastStore';
import { mapUserResponseToData } from '../../../utils/userMapper';
import { useTakePhoto } from '../../../shared/camera/useTakePhoto';
import { compressImage } from '../../../shared/utils/imageCompressor';
import { ScreenLayout } from '../../../shared/components/layout/ScreenLayout';
import { GlassButton } from '../../../shared/components/ui/Glass';
import { useTheme } from '../../../shared/hooks/useTheme';
import { getImageSource } from '../../../shared/utils/image';
import { Colors, font, glass, radius } from '../../../shared/theme/theme';
import { showAlert } from '../../../shared/alert/showAlert';
import { authErrorCode } from '../../../services/api/auth';
import {
  formatChangeDate,
  isValidUsername,
  normalizeUsername,
  USERNAME_MAX,
  USERNAME_RULES,
  usernameErrorMessage,
  usernameInput,
} from '../../../shared/username';


export default function EditProfileScreen() {
  const navigation = useNavigation();
  const queryClient = useQueryClient();
  const { colors } = useTheme();
  const { userData, setUserData } = useUserStore();
  const { showToast } = useToastStore();
  const {
    relationshipTypes: relationshipTypeOptions,
    genders: interestedInOptions,
    languages: languagesOptions,
    interests: interestsOptions,
    isLoaded,
    fetchMasterData
  } = useMasterStore();

  useEffect(() => {
    if (!isLoaded) {
      fetchMasterData();
    }
  }, [isLoaded]);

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
  const [gridWidth, setGridWidth] = useState(0);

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

  const addPhoto = async (uri: string) => {
    setUploading(true);
    try {
      const { uri: compressedUri } = await compressImage(uri);
      setPhotos((current) => [...current, { url: compressedUri, isMain: current.length === 0 } satisfies UserPhoto]);
    } catch {
      showToast('Failed to process photo', 'error');
    } finally {
      setUploading(false);
    }
  };

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      showToast('We need access to your photos to continue.', 'error');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [3, 4],
      quality: 1,
    });
    if (!result.canceled && result.assets.length > 0) addPhoto(result.assets[0].uri);
  };

  const { takePhoto, camera } = useTakePhoto({
    aspect: [3, 4],
    onPhoto: addPhoto,
    onPermissionDenied: () => showToast('We need camera permission to take pictures.', 'error'),
  });

  const showPhotoOptions = () => {
    showAlert('Add Photo', 'Choose an option', [
      { text: 'Take Photo', onPress: takePhoto },
      { text: 'Choose from Gallery', onPress: pickImage },
      { text: 'Cancel', style: 'cancel' }
    ]);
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
  const photoSize = gridWidth > 0 ? (gridWidth - PHOTO_GAP * 2) / 3 : 0;

  return (
    <ScreenLayout>
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={[styles.roundButton, { backgroundColor: colors.surface }]}
          accessibilityRole="button"
          accessibilityLabel="Back to profile"
        >
          <ChevronLeft size={24} color={colors.text} strokeWidth={2.6} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]} accessibilityRole="header">Edit Profile</Text>
        <TouchableOpacity
          onPress={handleSave}
          disabled={isSaving}
          style={styles.saveButton}
          accessibilityRole="button"
          accessibilityLabel="Save profile"
          accessibilityState={{ disabled: isSaving, busy: isSaving }}
        >
          {isSaving ? (
            <ActivityIndicator size="small" color={colors.primaryText} />
          ) : (
            <Text style={[styles.saveText, { color: colors.primaryText }]}>Save</Text>
          )}
        </TouchableOpacity>
      </View>
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scrollContent}
      >
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.titleBlock}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Photos</Text>
            <Text style={[styles.sectionSubtitle, { color: colors.textSecondary }]}>Add at least 2 photos. Tap to set main.</Text>
          </View>
          <View style={styles.photoGrid} onLayout={(e) => setGridWidth(e.nativeEvent.layout.width)}>
            {photoSize > 0 && photos.map((photo, index) => {
              const isMain = mainPhotoIndex === index;
              return (
                <TouchableOpacity
                  key={index}
                  style={[styles.photoBox, { width: photoSize, backgroundColor: colors.surface2 }]}
                  onPress={() => setMainPhotoIndex(index)}
                  accessibilityRole="button"
                  accessibilityLabel={isMain ? `Photo ${index + 1}, main` : `Photo ${index + 1}, tap to set as main`}
                  accessibilityState={{ selected: isMain }}
                >
                  <Image source={getImageSource(photo.url)} style={styles.image} />
                  {isMain && (
                    <>
                      <View pointerEvents="none" style={[styles.mainOutline, { borderColor: colors.primary }]} />
                      <View style={[styles.mainBadge, { backgroundColor: colors.primary }]}>
                        <Star size={11} color={colors.white} fill={colors.white} />
                        <Text style={[styles.mainBadgeText, { color: colors.white }]}>Main</Text>
                      </View>
                    </>
                  )}
                  <GlassButton
                    size={26}
                    style={styles.removeBtn}
                    hitSlop={9}
                    onPress={() => removePhoto(index)}
                    accessibilityLabel={`Remove photo ${index + 1}`}
                  >
                    <X size={13} color={glass.content} strokeWidth={3} />
                  </GlassButton>
                </TouchableOpacity>
              );
            })}
            {photoSize > 0 && photos.length < 6 && (
              <TouchableOpacity
                style={[
                  styles.photoBox,
                  styles.addPhotoBox,
                  { width: photoSize, borderColor: colors.textSecondary + '55', backgroundColor: colors.background },
                ]}
                onPress={showPhotoOptions}
                accessibilityRole="button"
                accessibilityLabel="Add photo"
              >
                <Camera size={24} color={colors.textSecondary} />
                <Text style={[styles.addPhotoText, { color: colors.textSecondary }]}>Add Photo</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Gender</Text>
          <View style={styles.genderRow}>
            <Text style={[styles.genderText, { color: colors.text }]}>
              {userData.gender?.name || 'Not specified'}
            </Text>
            <Lock size={16} color={colors.textSecondary} accessibilityLabel="Can't be changed" />
          </View>
        </View>

        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Name</Text>
          <TextInput
            style={[styles.input, inputColors(colors)]}
            value={name}
            onChangeText={setName}
            maxLength={15}
            placeholder="Your name"
            placeholderTextColor={colors.textSecondary}
            accessibilityLabel="Name"
          />
        </View>

        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.genderRow}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Username</Text>
            {usernameLockedUntil && <Lock size={15} color={colors.textSecondary} accessibilityLabel="Locked for now" />}
          </View>
          <View
            style={[
              styles.input,
              styles.handle,
              inputColors(colors),
              usernameError && { borderColor: colors.error, borderWidth: 1.5 },
              usernameLockedUntil && styles.handleLocked,
            ]}
          >
            <Text style={[styles.handleAt, { color: colors.textSecondary }]}>@</Text>
            <TextInput
              style={[styles.handleInput, { color: colors.text }]}
              value={username}
              onChangeText={(text) => {
                setUsername(usernameInput(text));
                setUsernameError(undefined);
              }}
              editable={!usernameLockedUntil}
              maxLength={USERNAME_MAX}
              autoCapitalize="none"
              autoCorrect={false}
              spellCheck={false}
              placeholder="username"
              placeholderTextColor={colors.textSecondary}
              accessibilityLabel="Username"
              accessibilityHint={usernameError}
            />
          </View>
          <Text style={[styles.handleHint, { color: usernameError ? colors.error : colors.textSecondary }]}>
            {usernameError ??
              (usernameLockedUntil
                ? `You can change it again on ${formatChangeDate(usernameLockedUntil)}.`
                : `${USERNAME_RULES} You can change it once every 30 days.`)}
          </Text>
        </View>

        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>About yourself</Text>
          <TextInput
            style={[styles.input, styles.textArea, inputColors(colors)]}
            value={bio}
            onChangeText={setBio}
            maxLength={500}
            placeholder="Tell us about yourself..."
            placeholderTextColor={colors.textSecondary}
            multiline
            numberOfLines={4}
            accessibilityLabel="About yourself"
          />
          <Text style={[styles.counter, { color: colors.textSecondary }]}>{bio.length}/500</Text>
        </View>

        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Looking for</Text>
          <View style={styles.selectionList} accessibilityRole="radiogroup">
            {relationshipTypeOptions.map((option: MasterItem) => {
              const selected = relationshipType.includes(option.id);
              return (
                <TouchableOpacity
                  key={option.id}
                  onPress={() => toggleRelationshipType(option.id)}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected }}
                  style={[
                    styles.selectionRow,
                    { backgroundColor: colors.surface2, borderColor: colors.border },
                    selected && { borderColor: colors.primary, backgroundColor: colors.primarySoft, borderWidth: 1.5 },
                  ]}
                >
                  {!!option.icon && <Text style={styles.rowEmoji}>{option.icon}</Text>}
                  <Text style={[styles.rowText, { color: colors.text }, selected && styles.selectedText]}>
                    {option.name}
                  </Text>
                  {selected && (
                    <View style={[styles.checkDot, { backgroundColor: colors.primary }]}>
                      <Check size={13} color={colors.white} strokeWidth={3.4} />
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Interested in</Text>
          <View style={styles.chips}>
            {interestedInOptions.map((option: MasterItem) => (
              <Chip
                key={option.id}
                option={option}
                selected={interestedIn.includes(option.id)}
                onPress={() => toggleInterestedIn(option.id)}
                colors={colors}
              />
            ))}
          </View>
        </View>

        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Languages I speak</Text>
          <View style={styles.chips}>
            {languagesOptions.map((option: MasterItem) => (
              <Chip
                key={option.id}
                option={option}
                selected={languages.includes(option.id)}
                onPress={() => toggleLanguage(option.id)}
                colors={colors}
              />
            ))}
          </View>
        </View>

        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>
            Height: <Text style={{ color: colors.text }}>{height} cm</Text>
          </Text>
          <Slider
            style={styles.slider}
            minimumValue={0}
            maximumValue={220}
            step={1}
            value={height}
            onValueChange={setHeight}
            minimumTrackTintColor={colors.primary}
            maximumTrackTintColor={colors.surface2}
            thumbTintColor={colors.primary}
            accessibilityLabel="Height"
          />
          <View style={styles.rangeLabels}>
            <Text style={[styles.rangeText, { color: colors.textSecondary }]}>0 cm</Text>
            <Text style={[styles.rangeText, { color: colors.textSecondary }]}>220 cm</Text>
          </View>
        </View>

        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>
            Your interests <Text style={styles.labelNote}>(3 to 5)</Text>
          </Text>
          <View style={styles.chips}>
            {interestsOptions.map((option: MasterItem) => (
              <Chip
                key={option.id}
                option={option}
                selected={interests.includes(option.id)}
                onPress={() => toggleInterest(option.id)}
                colors={colors}
              />
            ))}
          </View>
        </View>
      </ScrollView>
      {camera}
    </ScreenLayout>
  );
}

const PHOTO_GAP = 8;

const inputColors = (colors: Colors) => ({
  backgroundColor: colors.surface2,
  borderColor: colors.border,
  color: colors.text,
});

function Chip({ option, selected, onPress, colors }: {
  option: MasterItem;
  selected: boolean;
  onPress: () => void;
  colors: Colors;
}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      hitSlop={{ top: 3, bottom: 3 }}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={[
        styles.chip,
        { backgroundColor: colors.surface2, borderColor: colors.border },
        selected && { borderColor: colors.primary, backgroundColor: colors.primarySoft, borderWidth: 1.5 },
      ]}
    >
      {!!option.icon && <Text style={styles.chipEmoji}>{option.icon}</Text>}
      <Text style={[styles.chipText, { color: selected ? colors.primaryText : colors.text }, selected && styles.selectedChipText]}>
        {option.name}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingTop: 14,
    paddingBottom: 12,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
  },
  roundButton: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    ...font('extrabold', 17),
    flex: 1,
    textAlign: 'center',
  },
  saveButton: {
    width: 56,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveText: {
    ...font('extrabold', 16),
  },
  scrollContent: {
    paddingTop: 16,
    paddingHorizontal: 10,
    paddingBottom: 40,
    gap: 10,
  },
  card: {
    borderWidth: 1,
    borderRadius: radius.section,
    padding: 16,
    gap: 12,
  },
  titleBlock: {
    gap: 2,
  },
  sectionTitle: {
    ...font('extrabold', 18),
  },
  sectionSubtitle: {
    ...font('regular', 13),
  },
  label: {
    ...font('bold', 12),
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  labelNote: {
    ...font('semibold', 12),
    letterSpacing: 0,
    textTransform: 'none',
  },
  photoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: PHOTO_GAP,
  },
  photoBox: {
    height: 146,
    borderRadius: 18,
    overflow: 'hidden',
  },
  addPhotoBox: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
  addPhotoText: {
    ...font('bold', 12),
  },
  image: {
    width: '100%',
    height: '100%',
  },
  mainOutline: {
    ...StyleSheet.absoluteFillObject,
    borderWidth: 2,
    borderRadius: 18,
  },
  mainBadge: {
    position: 'absolute',
    left: 7,
    bottom: 7,
    height: 24,
    paddingHorizontal: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: radius.pill,
  },
  mainBadgeText: {
    ...font('extrabold', 11),
  },
  removeBtn: {
    position: 'absolute',
    top: 7,
    right: 7,
  },
  genderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  genderText: {
    ...font('bold', 16),
  },
  handle: { flexDirection: 'row', alignItems: 'center' },
  handleLocked: { opacity: 0.6 },
  handleAt: { ...font('bold', 15), marginRight: 2 },
  handleInput: { ...font('semibold', 15), flex: 1, minWidth: 0, height: '100%', padding: 0 },
  handleHint: { ...font('medium', 12, 17), marginTop: -4 },
  input: {
    ...font('semibold', 15),
    height: 48,
    borderWidth: 1,
    borderRadius: radius.control,
    paddingHorizontal: 14,
  },
  textArea: {
    height: 108,
    paddingTop: 12,
    paddingBottom: 12,
    lineHeight: 22,
    textAlignVertical: 'top',
  },
  counter: {
    ...font('semibold', 12),
    alignSelf: 'flex-end',
    marginTop: -4,
  },
  selectionList: {
    gap: 8,
  },
  selectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    height: 50,
    paddingHorizontal: 14,
    borderRadius: radius.control,
    borderWidth: 1,
  },
  rowEmoji: {
    fontSize: 20,
  },
  rowText: {
    ...font('semibold', 15),
    flex: 1,
  },
  selectedText: {
    ...font('extrabold', 15),
  },
  checkDot: {
    width: 22,
    height: 22,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    height: 38,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  chipEmoji: {
    fontSize: 14,
  },
  chipText: {
    ...font('semibold', 14),
  },
  selectedChipText: {
    ...font('extrabold', 14),
  },
  slider: {
    width: '100%',
    height: 28,
  },
  rangeLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  rangeText: {
    ...font('semibold', 12),
  },
});
