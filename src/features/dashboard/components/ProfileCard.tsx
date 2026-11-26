import React, { useEffect, useState } from 'react';
import { Dimensions, Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BadgeCheck, ChevronUp, Heart, Languages, MapPin, Ruler, Sparkles } from 'lucide-react-native';

import { Profile } from '../../../shared/types/profile';
import { getImageSource } from '../../../shared/utils/image';
import { FactKind, factsFor, placeOf } from './profileFacts';

const { height: screenHeight } = Dimensions.get('window');
// Leaves room below for the cards peeking behind and the action buttons.
const CARD_HEIGHT = screenHeight * 0.72;

const ICONS: Partial<Record<FactKind, React.ReactNode>> = {
  looking: <Heart size={13} color="#fff" />,
  height: <Ruler size={13} color="#fff" />,
  languages: <Languages size={13} color="#fff" />,
};

interface ProfileCardProps {
  profile: Profile;
  onToggleDetail?: (isDetailMode: boolean, config?: { hideActions?: boolean }) => void;
}

/**
 * A person in the deck: their photos (tap the left or right side to browse),
 * then name, age, where they are and a few facts as chips. Tapping the lower
 * part or the arrow opens the full profile.
 */
export default function ProfileCard({ profile, onToggleDetail }: ProfileCardProps) {
  const [photo, setPhoto] = useState(0);
  const photos = profile.photos ?? [];
  const verified = !!(profile.verifiedAt || profile.verified);
  const chips = factsFor(profile);
  const place = placeOf(profile);
  const open = () => onToggleDetail?.(true, { hideActions: true });

  // A new person starts at their first photo; their other photos load ahead.
  useEffect(() => {
    setPhoto(0);
    for (const url of photos.slice(1)) {
      if (typeof url === 'string') Image.prefetch(url).catch(() => undefined);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile.id]);

  return (
    <View style={styles.card} collapsable={false}>
      <Image key={`${profile.id}-${photo}`} source={getImageSource(photos[photo])} style={styles.image} />

      {photos.length > 1 && (
        <View style={styles.progress} pointerEvents="none">
          {photos.map((_, i) => (
            <View key={i} style={[styles.segment, i === photo && styles.segmentActive]} />
          ))}
        </View>
      )}

      {profile.isPlusMember && (
        <View style={styles.plus} pointerEvents="none">
          <Sparkles size={12} color="#fff" />
          <Text style={styles.plusText}>PLUS</Text>
        </View>
      )}

      {/* Upper part: browse the photos. */}
      {photos.length > 1 && (
        <View style={styles.browse} collapsable={false}>
          <TouchableOpacity
            style={styles.half}
            activeOpacity={1}
            onPress={() => setPhoto((p) => Math.max(0, p - 1))}
            accessibilityLabel="Previous photo"
          />
          <TouchableOpacity
            style={styles.half}
            activeOpacity={1}
            onPress={() => setPhoto((p) => Math.min(photos.length - 1, p + 1))}
            accessibilityLabel="Next photo"
          />
        </View>
      )}

      <LinearGradient
        colors={['transparent', 'rgba(0,0,0,0.35)', 'rgba(0,0,0,0.85)']}
        locations={[0, 0.35, 1]}
        style={styles.shade}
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
        <View style={styles.nameRow}>
          <View style={styles.nameBlock}>
            <Text style={styles.name} numberOfLines={1}>
              {profile.name}
              {profile.age > 0 && <Text style={styles.age}> {profile.age}</Text>}
            </Text>
            {verified && <BadgeCheck size={24} color="#fff" fill="#3b82f6" style={styles.verified} />}
          </View>
          <View style={styles.more}>
            <ChevronUp size={22} color="#111827" strokeWidth={2.5} />
          </View>
        </View>

        {!!place && (
          <View style={styles.placeRow}>
            <MapPin size={14} color="rgba(255,255,255,0.85)" />
            <Text style={styles.place} numberOfLines={1}>
              {place}
            </Text>
          </View>
        )}

        {!!profile.bio && (
          <Text style={styles.bio} numberOfLines={2}>
            {profile.bio}
          </Text>
        )}

        {chips.length > 0 && (
          <View style={styles.chips}>
            {chips.map((c) => (
              <View key={c.key} style={styles.chip}>
                {ICONS[c.kind]}
                <Text style={styles.chipText} numberOfLines={1}>
                  {c.label}
                </Text>
              </View>
            ))}
          </View>
        )}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    height: CARD_HEIGHT,
    backgroundColor: '#1f2937',
  },
  image: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  progress: {
    position: 'absolute',
    top: 10,
    left: 12,
    right: 12,
    flexDirection: 'row',
    gap: 4,
  },
  segment: {
    flex: 1,
    height: 3,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.35)',
  },
  segmentActive: {
    backgroundColor: '#fff',
  },
  plus: {
    position: 'absolute',
    top: 22,
    right: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(124,58,237,0.9)',
  },
  plusText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
  },
  browse: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: '45%',
    flexDirection: 'row',
  },
  half: {
    flex: 1,
  },
  shade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '55%',
  },
  info: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 20,
    paddingTop: 40,
    paddingBottom: 20,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  nameBlock: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  name: {
    flexShrink: 1,
    color: '#fff',
    fontSize: 30,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  age: {
    fontSize: 26,
    fontWeight: '400',
  },
  verified: {
    marginLeft: 8,
  },
  more: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 4,
  },
  place: {
    flexShrink: 1,
    color: 'rgba(255,255,255,0.85)',
    fontSize: 15,
    fontWeight: '500',
  },
  bio: {
    marginTop: 10,
    color: 'rgba(255,255,255,0.92)',
    fontSize: 15,
    lineHeight: 21,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 14,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    maxWidth: '100%',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.35)',
  },
  chipText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
  },
});
