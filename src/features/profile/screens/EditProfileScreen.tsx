import React, { useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView, TextInput, ActivityIndicator } from 'react-native';
import { ChevronLeft, Lock } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import Slider from '@react-native-community/slider';

import { MasterItem } from '../../../shared/types/user';
import { useMasterStore } from '../../../store/useMasterStore';
import { ScreenLayout } from '../../../shared/components/layout/ScreenLayout';
import { useTheme } from '../../../shared/hooks/useTheme';
import { useEditProfileForm } from '../hooks/useEditProfileForm';
import { useProfilePhotoPicker } from '../hooks/useProfilePhotoPicker';
import { PhotoGridCard } from '../components/edit-profile/PhotoGridCard';
import { UsernameCard } from '../components/edit-profile/UsernameCard';
import { RelationshipTypeCard } from '../components/edit-profile/RelationshipTypeCard';
import { Chip } from '../components/edit-profile/Chip';
import { inputColors, styles } from './EditProfileScreen.styles';


export default function EditProfileScreen() {
  const navigation = useNavigation();
  const { colors } = useTheme();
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

  const {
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
  } = useEditProfileForm();

  const { showPhotoOptions, camera } = useProfilePhotoPicker({ setPhotos, setUploading });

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
        <PhotoGridCard
          photos={photos}
          mainPhotoIndex={mainPhotoIndex}
          onSetMain={setMainPhotoIndex}
          onRemove={removePhoto}
          onAdd={showPhotoOptions}
        />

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

        <UsernameCard
          username={username}
          setUsername={setUsername}
          usernameError={usernameError}
          setUsernameError={setUsernameError}
          usernameLockedUntil={usernameLockedUntil}
        />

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

        <RelationshipTypeCard
          options={relationshipTypeOptions}
          relationshipType={relationshipType}
          onToggle={toggleRelationshipType}
        />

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
