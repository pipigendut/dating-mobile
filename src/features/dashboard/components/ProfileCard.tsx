import React, { useEffect, useMemo, useState } from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BadgeCheck, MapPin, Sparkles } from 'lucide-react-native';

import { Profile } from '../../../shared/types/profile';
import { getImageSource } from '../../../shared/utils/image';
import { GlassChip } from '../../../shared/components/ui/Glass';
import { darkColors, font, glass, VERIFIED_BLUE } from '../../../shared/theme/theme';
import { useUserStore } from '../../../store/useUserStore';
import { factsFor, placeOf } from './profileFacts';
import { CARD_ACTIONS_SPACE, CARD_HEADER_SPACE } from '../deck/SwipeDeck';

interface ProfileCardProps {
  profile: Profile;
  /** The card fills the deck: its height comes from the space the deck has. */
  height: number;
  onToggleDetail?: (isDetailMode: boolean) => void;
}

/**
 * A person in the deck: their photos fill the card (tap the left or right side
 * to browse), with name, age, a few facts as chips and the start of their bio
 * at the bottom. Tapping that part opens the full profile. The deck's header
 * and choices are drawn over the top and bottom of the card.
 */
export default function ProfileCard({ profile, height, onToggleDetail }: ProfileCardProps) {
  const [photo, setPhoto] = useState(0);
  const photos = profile.photos ?? [];
  const verified = !!(profile.verifiedAt || profile.verified);
  const facts = factsFor(profile);
  const place = placeOf(profile);
  const heightFact = facts.find((f) => f.kind === 'height');
  const lookingFact = facts.find((f) => f.kind === 'looking');
  const myInterests = useUserStore((s) => s.userData.interests);
  // Profile interests are "icon name", built the same way by the mapper.
  const shared = useMemo(() => {
    const mine = new Set((myInterests ?? []).map((i) => `${i.icon ?? ''} ${i.name}`.trim()));
    return (profile.interests ?? []).filter((i) => mine.has(i));
  }, [myInterests, profile.interests]);
  const open = () => onToggleDetail?.(true);

  // A new person starts at their first photo; their other photos load ahead.
  useEffect(() => {
    setPhoto(0);
    for (const url of photos.slice(1)) {
      if (typeof url === 'string') Image.prefetch(url).catch(() => undefined);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile.id]);

  return (
    <View style={[styles.card, { height }]} collapsable={false}>
      <Image key={`${profile.id}-${photo}`} source={getImageSource(photos[photo])} style={styles.image} />

      <LinearGradient
        colors={['rgba(0,0,0,0.45)', 'rgba(0,0,0,0)']}
        style={styles.shadeTop}
        pointerEvents="none"
      />

      {photos.length > 1 && (
        <View style={styles.progress} pointerEvents="none">
          {photos.map((_, i) => (
            <View key={i} style={[styles.segment, i === photo && styles.segmentActive]} />
          ))}
        </View>
      )}

      {/* Upper part: browse the photos. */}
      {photos.length > 1 && (
        <View style={styles.browse} collapsable={false}>
          <TouchableOpacity
            style={styles.half}
            activeOpacity={1}
            onPress={() => setPhoto((p) => Math.max(0, p - 1))}
            accessibilityRole="button"
            accessibilityLabel="Previous photo"
          />
          <TouchableOpacity
            style={styles.half}
            activeOpacity={1}
            onPress={() => setPhoto((p) => Math.min(photos.length - 1, p + 1))}
            accessibilityRole="button"
            accessibilityLabel="Next photo"
          />
        </View>
      )}

      <LinearGradient
        colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.4)', 'rgba(0,0,0,0.88)']}
        locations={[0, 0.32, 1]}
        style={styles.shadeBottom}
        pointerEvents="none"
      />

      {/* Lower part: who they are; a tap opens the profile. */}
      <TouchableOpacity
        style={styles.info}
        activeOpacity={0.9}
        onPress={open}
        accessibilityRole="button"
        accessibilityLabel={`Open ${profile.name}'s profile`}
      >
        {profile.isPlusMember && (
          <View style={styles.plus}>
            <Sparkles size={12} color={glass.content} />
            <Text style={styles.plusText}>PLUS</Text>
          </View>
        )}

        <View style={styles.nameRow}>
          <Text style={styles.name} numberOfLines={1}>
            {profile.name}
            {profile.age > 0 && <Text style={styles.age}>  {profile.age}</Text>}
          </Text>
          {verified && (
            <BadgeCheck size={24} color={glass.content} fill={VERIFIED_BLUE} accessibilityLabel="Verified" />
          )}
        </View>

        <View style={styles.chips}>
          {!!place && (
            <GlassChip icon={<MapPin size={13} color={glass.content} />} label={place} style={styles.chip} />
          )}
          {heightFact && <GlassChip label={heightFact.label} style={styles.chip} />}
          {lookingFact && <GlassChip label={lookingFact.label} style={styles.chip} />}
          {shared.length > 0 && (
            <GlassChip
              tone="shared"
              label={`Both like ${shared[0]}${shared.length > 1 ? ` +${shared.length - 1}` : ''}`}
              style={styles.chip}
            />
          )}
        </View>

        {!!profile.bio && (
          <Text style={styles.bio} numberOfLines={2}>
            {`“${profile.bio}”`}
          </Text>
        )}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    // Shown while the photo loads; photos look the same in both themes.
    backgroundColor: darkColors.surface2,
  },
  image: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  shadeTop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 150,
  },
  progress: {
    position: 'absolute',
    top: CARD_HEADER_SPACE,
    left: 20,
    right: 20,
    flexDirection: 'row',
    gap: 4,
  },
  segment: {
    flex: 1,
    height: 3,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.4)',
  },
  segmentActive: {
    backgroundColor: glass.content,
  },
  browse: {
    position: 'absolute',
    top: CARD_HEADER_SPACE,
    left: 0,
    right: 0,
    bottom: '45%',
    flexDirection: 'row',
  },
  half: {
    flex: 1,
  },
  shadeBottom: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '62%',
  },
  info: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 18,
    paddingTop: 24,
    paddingBottom: CARD_ACTIONS_SPACE,
    gap: 10,
  },
  plus: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(124,58,237,0.9)',
  },
  plusText: {
    ...font('extrabold', 11),
    color: glass.content,
    letterSpacing: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  name: {
    ...font('extrabold', 32, 38),
    flexShrink: 1,
    color: glass.content,
    letterSpacing: -0.6,
  },
  age: {
    ...font('regular', 28),
    letterSpacing: 0,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  chip: {
    maxWidth: '100%',
  },
  bio: {
    ...font('regular', 15, 21),
    color: 'rgba(255,255,255,0.95)',
  },
});
