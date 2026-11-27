import React, { useEffect, useMemo, useState } from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MapPin, Users } from 'lucide-react-native';

import { Profile } from '../../../shared/types/profile';
import { DEFAULT_IMAGES } from '../../../shared/constants/images';
import { getImageSource } from '../../../shared/utils/image';
import { GlassChip } from '../../../shared/components/ui/Glass';
import { darkColors, font, glass } from '../../../shared/theme/theme';
import { groupFacts, membersOf, placeOfGroup } from './groupFacts';
import { CARD_ACTIONS_SPACE, CARD_HEADER_SPACE } from '../deck/SwipeDeck';

interface GroupCardProps {
  profile: Profile;
  /** The card fills the deck: its height comes from the space the deck has. */
  height: number;
  onToggleDetail?: (isDetailMode: boolean) => void;
}

/**
 * A double-date group in the deck, like ProfileCard: the members' photos side
 * by side (tap left or right to browse them together), then the group's name,
 * how far it is and who is in it. The lower part opens the group's profile.
 */
export default function GroupCard({ profile, height, onToggleDetail }: GroupCardProps) {
  const members = useMemo(() => membersOf(profile), [profile]);
  const shown = members.slice(0, 4);
  const pages = Math.max(1, ...shown.map((m) => m.photos.length || 1));
  const [page, setPage] = useState(0);
  const facts = groupFacts(profile);
  const place = placeOfGroup(profile);
  const open = () => onToggleDetail?.(true);

  // A new group starts at the first photos.
  useEffect(() => setPage(0), [profile.id]);

  const photoOf = (photos: string[]) =>
    photos.length ? photos[Math.min(page, photos.length - 1)] : DEFAULT_IMAGES.SWIPE_PLACEHOLDER;
  const rows = shown.length <= 2 ? [shown] : [shown.slice(0, 2), shown.slice(2)];

  return (
    <View style={[styles.card, { height }]} collapsable={false}>
      <View style={styles.grid}>
        {rows.map((row, r) => (
          <View key={r} style={styles.gridRow}>
            {row.map((m) => (
              <Image key={m.id} source={getImageSource(photoOf(m.photos))} style={styles.gridImage} />
            ))}
          </View>
        ))}
      </View>

      <LinearGradient
        colors={['rgba(0,0,0,0.45)', 'rgba(0,0,0,0)']}
        style={styles.shadeTop}
        pointerEvents="none"
      />

      {pages > 1 && (
        <View style={styles.progress} pointerEvents="none">
          {Array.from({ length: pages }).map((_, i) => (
            <View key={i} style={[styles.segment, i === page && styles.segmentActive]} />
          ))}
        </View>
      )}

      {pages > 1 && (
        <View style={styles.browse} collapsable={false}>
          <TouchableOpacity
            style={styles.half}
            activeOpacity={1}
            onPress={() => setPage((p) => Math.max(0, p - 1))}
            accessibilityRole="button"
            accessibilityLabel="Previous photos"
          />
          <TouchableOpacity
            style={styles.half}
            activeOpacity={1}
            onPress={() => setPage((p) => Math.min(pages - 1, p + 1))}
            accessibilityRole="button"
            accessibilityLabel="Next photos"
          />
        </View>
      )}

      <LinearGradient
        colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.4)', 'rgba(0,0,0,0.88)']}
        locations={[0, 0.32, 1]}
        style={styles.shadeBottom}
        pointerEvents="none"
      />

      <TouchableOpacity
        style={styles.info}
        activeOpacity={0.9}
        onPress={open}
        accessibilityRole="button"
        accessibilityLabel={`Open the group ${profile.name}`}
      >
        <View style={styles.nameRow}>
          <Text style={styles.name} numberOfLines={1}>
            {profile.name}
          </Text>
          <GlassChip
            icon={<Users size={14} color={glass.content} />}
            label={String(members.length)}
            textStyle={styles.countText}
          />
        </View>

        <View style={styles.chips}>
          {!!place && (
            <GlassChip icon={<MapPin size={13} color={glass.content} />} label={place} style={styles.chip} />
          )}
          {facts.map((f) => (
            <GlassChip key={f.key} label={f.label} style={styles.chip} />
          ))}
        </View>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    // Shown while the photos load; photos look the same in both themes.
    backgroundColor: darkColors.surface2,
  },
  grid: {
    ...StyleSheet.absoluteFillObject,
    gap: 2,
  },
  gridRow: {
    flex: 1,
    flexDirection: 'row',
    gap: 2,
  },
  gridImage: {
    flex: 1,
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
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  name: {
    // A little smaller than a person's name: group names run longer.
    ...font('extrabold', 28, 34),
    flexShrink: 1,
    color: glass.content,
    letterSpacing: -0.5,
  },
  countText: {
    ...font('bold', 14),
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  chip: {
    maxWidth: '100%',
  },
});
