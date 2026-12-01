/** The user's own card on the profile tab, as others see it, with Settings, Edit and Preview. */
import React from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Settings as SettingsIcon, BadgeCheck, Eye } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { UserData } from '../../../../shared/types/user';
import { useTheme } from '../../../../shared/hooks/useTheme';
import { glass, VERIFIED_BLUE } from '../../../../shared/theme/theme';
import { GlassButton } from '../../../../shared/components/ui/Glass';
import { DEFAULT_IMAGES } from '../../../../shared/constants/images';
import { getImageSource } from '../../../../shared/utils/image';
import UsernameChip from '../UsernameChip';
import { styles } from './ProfileHero.styles';

interface ProfileHeroProps {
  userData: UserData;
  mainPhoto: string | undefined;
  isVerified: boolean;
  onPreview: () => void;
}

export function ProfileHero({ userData, mainPhoto, isVerified, onPreview }: ProfileHeroProps) {
  const navigation = useNavigation<any>();
  const { colors } = useTheme();

  return (
    <View style={[styles.hero, { backgroundColor: colors.surface2 }]}>
      <Image
        source={getImageSource(mainPhoto, DEFAULT_IMAGES.USER_AVATAR)}
        style={StyleSheet.absoluteFill}
        accessibilityLabel="Your main photo"
      />
      <LinearGradient
        colors={['rgba(0,0,0,0.45)', 'rgba(0,0,0,0)']}
        style={styles.shadeTop}
        pointerEvents="none"
      />
      <LinearGradient
        colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.4)', 'rgba(0,0,0,0.88)']}
        locations={[0, 0.32, 1]}
        style={styles.shadeBottom}
        pointerEvents="none"
      />
      <View style={styles.heroTop}>
        <GlassButton onPress={() => navigation.navigate('Settings')} accessibilityLabel="Settings">
          <SettingsIcon size={20} color={glass.content} />
        </GlassButton>
      </View>
      <View style={styles.heroBottom}>
        <View>
          <View style={styles.nameRow}>
            <Text style={styles.heroName} numberOfLines={1}>
              {userData.fullName}{userData.age ? `, ${userData.age}` : ''}
            </Text>
            {isVerified && <BadgeCheck size={24} color={glass.content} fill={VERIFIED_BLUE} />}
          </View>
          {!!userData.username && <UsernameChip username={userData.username} />}
          <Text style={styles.heroHint}>Others see your card without your username.</Text>
        </View>
        <View style={styles.heroActions}>
          <TouchableOpacity
            style={[styles.heroButton, styles.editButton, { backgroundColor: colors.primary }]}
            onPress={() => navigation.navigate('EditProfile')}
            accessibilityRole="button"
            accessibilityLabel="Edit profile"
            activeOpacity={0.85}
          >
            <Text style={styles.heroButtonText}>Edit profile</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.heroButton, styles.previewButton]}
            onPress={onPreview}
            accessibilityRole="button"
            accessibilityLabel="Preview your profile"
            activeOpacity={0.75}
          >
            <Eye size={16} color={glass.content} />
            <Text style={styles.heroButtonText}>Preview</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}
