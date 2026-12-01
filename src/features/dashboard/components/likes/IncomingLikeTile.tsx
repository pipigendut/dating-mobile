/** A tile in the "Likes you" grid: who liked you, or their blurred photos when locked. */
import React from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Star, Zap, Lock } from 'lucide-react-native';
import { IncomingLikeResponse } from '../../../../services/api/swipe';
import { glass } from '../../../../shared/theme/theme';
import { useTheme } from '../../../../shared/hooks/useTheme';
import { DEFAULT_IMAGES } from '../../../../shared/constants/images';
import { getImageSource } from '../../../../shared/utils/image';
import GroupGridPhoto from '../GroupLikeGrid';
import { placeOfGroup } from '../groupFacts';
import { Profile } from '../../../../shared/types/profile';
import { mapEntityToProfile } from '../../../../utils/userMapper';
import { styles } from './IncomingLikeTile.styles';

/** The boost badge sits on a photo, so it keeps the bright amber in both themes. */
const BOOST_ON_PHOTO = '#FCD34D';

/**
 * Who liked you, blurred by the server (a few pixels each): one photo, or a
 * group's members side by side. Scaled up and softened again here.
 */
function BlurredPhotos({ photos }: { photos: string[] }) {
  const shown = photos.filter(Boolean);
  if (shown.length === 0) return null;
  if (shown.length === 1) {
    return <Image source={{ uri: shown[0] }} style={StyleSheet.absoluteFill} blurRadius={12} />;
  }
  const rows = shown.length <= 2 ? [shown] : [shown.slice(0, 2), shown.slice(2, 4)];
  return (
    <View style={[StyleSheet.absoluteFill, styles.blurredGrid]}>
      {rows.map((row, r) => (
        <View key={r} style={styles.blurredRow}>
          {row.map((uri, i) => (
            <Image key={i} source={{ uri }} style={styles.blurredCell} blurRadius={12} />
          ))}
        </View>
      ))}
    </View>
  );
}

export function IncomingLikeTile({
  item,
  tileWidth,
  onUpgrade,
  onOpen,
}: {
  item: IncomingLikeResponse;
  tileWidth: number;
  onUpgrade: () => void;
  onOpen: (profile: Profile) => void;
}) {
  const { colors } = useTheme();

  const badges = (item: IncomingLikeResponse) => (
    <>
      {item.is_crush && (
        <View style={[styles.crushChip, { backgroundColor: colors.crush }]}>
          <Star size={12} color="#FFFFFF" fill="#FFFFFF" />
          <Text style={styles.crushChipText}>Crush</Text>
        </View>
      )}
      {item.is_boosted && (
        <View style={styles.boostBadge}>
          <Zap size={14} color={BOOST_ON_PHOTO} fill={BOOST_ON_PHOTO} />
        </View>
      )}
    </>
  );

  // Without see_likes the server leaves out who it is: its blurred photos.
  if (!('entity' in item)) {
    return (
      <TouchableOpacity
        style={[styles.tile, { width: tileWidth, backgroundColor: colors.surface2 }]}
        onPress={onUpgrade}
        activeOpacity={1}
        accessibilityRole="button"
        accessibilityLabel={`Someone liked you${item.is_crush ? ' with a crush' : ''}. Upgrade to see who`}
      >
        <BlurredPhotos photos={item.blurred_photos} />
        <View style={styles.lockOverlay} pointerEvents="none">
          <Lock size={26} color={glass.content} />
          <Text style={styles.lockText}>Liked you</Text>
        </View>
        {badges(item)}
      </TouchableOpacity>
    );
  }

  const profile = mapEntityToProfile(item.entity);
  if (!profile) return null;
  const name = profile.age > 0 ? `${profile.name}, ${profile.age}` : profile.name;
  const place = placeOfGroup(profile);

  return (
    <TouchableOpacity
      style={[styles.tile, { width: tileWidth, backgroundColor: colors.surface2 }]}
      onPress={() => onOpen(profile)}
      activeOpacity={0.85}
      accessibilityRole="button"
      accessibilityLabel={`${name}${item.is_crush ? ', sent you a crush' : ''}. Open profile`}
    >
      {profile.type === 'group' && profile.members ? (
        <GroupGridPhoto members={profile.members} style={StyleSheet.absoluteFill} />
      ) : (
        <Image source={getImageSource(profile.photos?.[0], DEFAULT_IMAGES.USER_AVATAR)} style={StyleSheet.absoluteFill} />
      )}
      <LinearGradient
        colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.4)', 'rgba(0,0,0,0.88)']}
        locations={[0, 0.32, 1]}
        style={styles.tileShade}
        pointerEvents="none"
      />
      <View style={styles.tileInfo} pointerEvents="none">
        <Text style={styles.tileName} numberOfLines={1}>{name}</Text>
        {!!place && <Text style={styles.tilePlace} numberOfLines={1}>{place}</Text>}
      </View>
      {badges(item)}
    </TouchableOpacity>
  );
}
