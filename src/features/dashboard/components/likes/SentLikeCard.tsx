/** A row in "Likes sent": who you liked, how long the like lasts, and a button to take it back. */
import React, { useState, useEffect } from 'react';
import { View, Text, Image, TouchableOpacity } from 'react-native';
import { Star, X, Clock, CheckCircle2 } from 'lucide-react-native';
import { SentLikeResponse } from '../../../../services/api/swipe';
import { Colors } from '../../../../shared/theme/theme';
import { useTheme } from '../../../../shared/hooks/useTheme';
import { DEFAULT_IMAGES } from '../../../../shared/constants/images';
import { getImageSource } from '../../../../shared/utils/image';
import GroupGridPhoto from '../GroupLikeGrid';
import { Profile } from '../../../../shared/types/profile';
import { mapEntityToProfile } from '../../../../utils/userMapper';
import { styles } from './SentLikeCard.styles';

const CountdownTimer = ({ expiresAt, colors }: { expiresAt: string, colors: Colors }) => {
  const [timeLeft, setTimeLeft] = useState('');

  useEffect(() => {
    const calculateTimeLeft = () => {
      const difference = +new Date(expiresAt) - +new Date();
      if (difference <= 0) return 'Expired';

      const days = Math.floor(difference / (1000 * 60 * 60 * 24));
      const hours = Math.floor((difference / (1000 * 60 * 60)) % 24);
      const minutes = Math.floor((difference / 1000 / 60) % 60);

      if (days > 0) return `${days}d ${hours}h left`;
      if (hours > 0) return `${hours}h ${minutes}m left`;
      return `${minutes}m left`;
    };

    setTimeLeft(calculateTimeLeft());
    const timer = setInterval(() => setTimeLeft(calculateTimeLeft()), 60000);
    return () => clearInterval(timer);
  }, [expiresAt]);

  const color = timeLeft === 'Expired' ? colors.error : colors.textSecondary;
  return (
    <View style={styles.countdownContainer}>
      <Clock size={12} color={color} />
      <Text style={[styles.sentTime, { color }]}>{timeLeft}</Text>
    </View>
  );
};

export function SentLikeCard({
  item,
  onOpen,
  onUnlike,
  unlikePending,
}: {
  item: SentLikeResponse;
  onOpen: (profile: Profile) => void;
  /** Takes the like back from the profile with this id. */
  onUnlike: (targetEntityId: string) => void;
  unlikePending: boolean;
}) {
  const { colors } = useTheme();
  const profile = mapEntityToProfile(item.entity);
  return (
    <TouchableOpacity
      style={[styles.sentItemCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
      onPress={() => {
        if (!profile) return;
        onOpen(profile);
      }}
      activeOpacity={0.85}
      accessibilityRole="button"
      accessibilityLabel={`${profile?.name || 'Profile'}. Open profile`}
    >
      {profile?.type === 'group' && profile?.members ? (
        <GroupGridPhoto
          members={profile.members}
          style={[styles.sentPhoto, { backgroundColor: colors.surface2 }]}
        />
      ) : (
        <Image
          source={getImageSource(profile?.photos?.[0], DEFAULT_IMAGES.USER_AVATAR)}
          style={[styles.sentPhoto, { backgroundColor: colors.surface2 }]}
        />
      )}
      <View style={styles.sentInfo}>
        <View style={styles.sentNameRow}>
          <Text style={[styles.sentName, { color: colors.text }]} numberOfLines={1}>
            {profile?.name}, {profile?.age || ''}
          </Text>
          {!!(profile?.verified) && (
            <CheckCircle2 size={16} color={colors.white} fill={colors.crush} />
          )}
          {item.is_crush && (
            <View style={[styles.crushChipSmall, { backgroundColor: colors.crush }]}>
              <Star size={10} color="#FFFFFF" fill="#FFFFFF" />
              <Text style={styles.crushChipSmallText}>Crush</Text>
            </View>
          )}
        </View>
        <CountdownTimer expiresAt={item.expires_at} colors={colors} />
      </View>
      <TouchableOpacity
        style={[styles.unlikeButton, { backgroundColor: colors.primarySoft }]}
        onPress={() => profile && onUnlike(profile.id)}
        disabled={unlikePending}
        accessibilityRole="button"
        accessibilityLabel={`Take back your like for ${profile?.name || 'this person'}`}
      >
        <X size={20} color={colors.primaryText} />
      </TouchableOpacity>
    </TouchableOpacity>
  );
}
