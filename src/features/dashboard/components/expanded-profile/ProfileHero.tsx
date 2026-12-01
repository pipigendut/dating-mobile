/** The photo header of ExpandedProfileModal: one person's hero photo, or a group's members side by side. */
import React, { useState } from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BadgeCheck, ChevronDown, MapPin, Users } from 'lucide-react-native';

import { Profile } from '../../../../shared/types/profile';
import { useTheme } from '../../../../shared/hooks/useTheme';
import { DEFAULT_IMAGES } from '../../../../shared/constants/images';
import { getImageSource } from '../../../../shared/utils/image';
import type { PublicProfile } from '../../../../shared/types/entity';
import { glass, VERIFIED_BLUE } from '../../../../shared/theme/theme';
import { GlassButton, GlassChip } from '../../../../shared/components/ui/Glass';
import { placeOf } from '../profileFacts';
import { styles } from './ProfileHero.styles';

function CloseButton({ onClose, top }: { onClose: () => void; top: number }) {
  return (
    <GlassButton
      size={44}
      style={[styles.close, { top: top + 8 }]}
      onPress={onClose}
      accessibilityLabel="Close profile"
    >
      <ChevronDown size={22} color={glass.content} strokeWidth={2.6} />
    </GlassButton>
  );
}

/** One bar per photo, lit up to the one shown. */
function ProgressBars({ count, active, top }: { count: number; active: number; top: number }) {
  if (count < 2) return null;
  return (
    <View style={[styles.bars, { top: top + 29 }]} pointerEvents="none">
      {Array.from({ length: count }, (_, i) => (
        <View key={i} style={[styles.bar, i === active && styles.barActive]} />
      ))}
    </View>
  );
}

function Shades() {
  return (
    <>
      <LinearGradient colors={['rgba(0,0,0,0.45)', 'rgba(0,0,0,0)']} style={styles.shadeTop} pointerEvents="none" />
      <LinearGradient
        colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.4)', 'rgba(0,0,0,0.88)']}
        locations={[0, 0.32, 1]}
        style={styles.shadeBottom}
        pointerEvents="none"
      />
    </>
  );
}

/**
 * Their first photo, with who they are over it, as on the card. A tap opens it
 * full screen; the other photos follow down the page.
 */
export function HeroPhoto({
  profile,
  onClose,
  top,
  onOpen,
}: {
  profile: Profile;
  onClose: () => void;
  top: number;
  onOpen: () => void;
}) {
  const { colors } = useTheme();
  const photos = profile.photos ?? [];
  const verified = !!profile.verified;
  const place = placeOf(profile);
  return (
    <View style={[styles.hero, { backgroundColor: colors.surface2 }]}>
      <Image source={getImageSource(photos[0], DEFAULT_IMAGES.SWIPE_PLACEHOLDER)} style={styles.heroImage} />
      {photos.length > 0 && (
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={0.9}
          onPress={onOpen}
          accessibilityRole="imagebutton"
          accessibilityLabel="Open photo full screen"
        />
      )}
      <Shades />
      <CloseButton onClose={onClose} top={top} />
      <View style={styles.heroInfo} pointerEvents="none">
        <View style={styles.heroNameRow}>
          <Text style={styles.heroName} numberOfLines={1}>
            {profile.name}
            {profile.age > 0 && <Text style={styles.heroAge}>  {profile.age}</Text>}
          </Text>
          {verified && <BadgeCheck size={26} color={glass.content} fill={VERIFIED_BLUE} accessibilityLabel="Verified" />}
        </View>
        {!!place && (
          <View style={styles.heroChips}>
            <GlassChip icon={<MapPin size={13} color={glass.content} strokeWidth={2.2} />} label={place} />
          </View>
        )}
      </View>
    </View>
  );
}

/** A group: its members' photos side by side, browsed together. */
export function GroupHeader({
  profile,
  members,
  onClose,
  top,
}: {
  profile: Profile;
  members: PublicProfile[];
  onClose: () => void;
  top: number;
}) {
  const { colors } = useTheme();
  const [index, setIndex] = useState(0);
  const shown = members.slice(0, 4);
  const pages = Math.max(1, ...shown.map((m) => m.photos?.length || 1));
  const photoOf = (m: PublicProfile) => {
    const list = m.photos ?? [];
    return list.length ? list[Math.min(index, list.length - 1)].url : DEFAULT_IMAGES.SWIPE_PLACEHOLDER;
  };
  const rows = shown.length <= 2 ? [shown] : [shown.slice(0, 2), shown.slice(2)];

  return (
    <View style={[styles.hero, { backgroundColor: colors.surface2 }]}>
      <View style={styles.grid}>
        {rows.map((row, r) => (
          <View key={r} style={styles.gridRow}>
            {row.map((m, i) => (
              <Image key={m.id ?? i} source={getImageSource(photoOf(m))} style={styles.gridImage} />
            ))}
          </View>
        ))}
      </View>
      {pages > 1 && (
        <View style={styles.browse}>
          <TouchableOpacity
            style={styles.half}
            activeOpacity={1}
            onPress={() => setIndex((p) => Math.max(0, p - 1))}
            accessibilityRole="button"
            accessibilityLabel="Previous photos"
          />
          <TouchableOpacity
            style={styles.half}
            activeOpacity={1}
            onPress={() => setIndex((p) => Math.min(pages - 1, p + 1))}
            accessibilityRole="button"
            accessibilityLabel="Next photos"
          />
        </View>
      )}
      <Shades />
      <ProgressBars count={pages} active={index} top={top} />
      <CloseButton onClose={onClose} top={top} />
      <View style={styles.heroInfo} pointerEvents="none">
        <Text style={styles.heroName} numberOfLines={1}>
          {profile.name}
        </Text>
        <View style={styles.heroChips}>
          <GlassChip
            icon={<Users size={13} color={glass.content} strokeWidth={2.2} />}
            label={`${members.length} members`}
          />
        </View>
      </View>
    </View>
  );
}
