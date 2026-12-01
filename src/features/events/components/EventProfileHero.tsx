/** Hero of an event profile: the first photo (or the primary color), name, age, city, back and report buttons. */
import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BadgeCheck, ChevronLeft, Flag, MapPin } from 'lucide-react-native';

import { GlassButton, GlassChip } from '../../../shared/components/ui/Glass';
import { font, glass, VERIFIED_BLUE } from '../../../shared/theme/theme';
import type { PublicProfile } from '../../../shared/types/entity';
import type { EventTheme } from '../theme';

const SHADE_TOP = ['rgba(0,0,0,0.45)', 'rgba(0,0,0,0)'] as const;
const SHADE_BOTTOM = ['rgba(0,0,0,0)', 'rgba(0,0,0,0.4)', 'rgba(0,0,0,0.88)'] as const;

interface Props {
  profile: PublicProfile;
  photos: { id: string; url: string }[];
  theme: EventTheme;
  width: number;
  heroHeight: number;
  topInset: number;
  isMe: boolean;
  onOpenPhoto: () => void;
  onBack: () => void;
  onReport: () => void;
}

export default function EventProfileHero({ profile, photos, theme, width, heroHeight, topInset, isMe, onOpenPhoto, onBack, onReport }: Props) {
  const hasPhotos = photos.length > 0;
  // Over a photo the name is white on a shade; with no photo it sits on the primary color.
  const onHero = hasPhotos ? glass.content : theme.onPrimary;
  return (
    <View style={[styles.hero, { height: heroHeight, backgroundColor: theme.primary }]}>
      {hasPhotos && (
        <TouchableOpacity
          activeOpacity={0.95}
          onPress={onOpenPhoto}
          style={StyleSheet.absoluteFill}
          accessibilityRole="imagebutton"
          accessibilityLabel={`Open ${profile.full_name}'s photo full screen`}
        >
          <Image source={{ uri: photos[0].url }} style={{ width, height: heroHeight }} />
        </TouchableOpacity>
      )}
      {hasPhotos && (
        <>
          <LinearGradient colors={SHADE_TOP} style={[styles.shadeTop, { height: topInset + 120 }]} pointerEvents="none" />
          <LinearGradient colors={SHADE_BOTTOM} locations={[0, 0.32, 1]} style={styles.shadeBottom} pointerEvents="none" />
        </>
      )}
      <View style={[styles.heroInfo, { bottom: 24 }]} pointerEvents="none">
        <View style={styles.nameRow}>
          <Text style={[styles.name, { color: onHero }]} numberOfLines={1}>
            {profile.full_name}
          </Text>
          {!!profile.age && <Text style={[styles.age, { color: onHero }]}>{profile.age}</Text>}
          {profile.is_verified && (
            <BadgeCheck size={26} color={glass.content} fill={VERIFIED_BLUE} accessibilityLabel="Verified" />
          )}
        </View>
        {!!profile.location_city && (
          <GlassChip
            label={profile.location_city}
            icon={<MapPin size={13} color={glass.content} strokeWidth={2.2} />}
            style={styles.cityChip}
          />
        )}
      </View>
      <GlassButton
        size={44}
        style={[styles.heroButton, { top: topInset + 14, left: 14 }]}
        onPress={onBack}
        accessibilityLabel="Back"
      >
        <ChevronLeft size={22} color={glass.content} strokeWidth={2.6} />
      </GlassButton>
      {!isMe && (
        <GlassButton
          size={44}
          style={[styles.heroButton, { top: topInset + 14, right: 14 }]}
          onPress={onReport}
          accessibilityLabel={`Report ${profile.full_name}`}
        >
          <Flag size={18} color={glass.content} strokeWidth={2.2} />
        </GlassButton>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { borderBottomLeftRadius: 28, borderBottomRightRadius: 28, overflow: 'hidden' },
  shadeTop: { position: 'absolute', left: 0, right: 0, top: 0 },
  shadeBottom: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '42%' },
  heroButton: { position: 'absolute' },
  heroInfo: { position: 'absolute', left: 20, right: 20, gap: 8 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  name: { ...font('extrabold', 34, 40), letterSpacing: -0.6, flexShrink: 1 },
  age: { ...font('regular', 30, 38) },
  cityChip: { alignSelf: 'flex-start' },
});
