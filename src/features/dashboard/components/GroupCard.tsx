import React, { useEffect, useMemo, useState } from 'react';
import { Dimensions, Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ChevronUp, MapPin, Users } from 'lucide-react-native';

import { Profile } from '../../../shared/types/profile';
import { DEFAULT_IMAGES } from '../../../shared/constants/images';
import { getImageSource } from '../../../shared/utils/image';
import { groupFacts, membersOf, placeOfGroup } from './groupFacts';

const { height: screenHeight } = Dimensions.get('window');
// Same as ProfileCard: room below for the cards behind and the buttons.
const CARD_HEIGHT = screenHeight * 0.72;

interface GroupCardProps {
  profile: Profile;
  onToggleDetail?: (isDetailMode: boolean, config?: { hideActions?: boolean }) => void;
}

/**
 * A double-date group in the deck, like ProfileCard: the members' photos side
 * by side (tap left or right to browse them together), then the group's name,
 * how far it is and who is in it. The lower part opens the group's profile.
 */
export default function GroupCard({ profile, onToggleDetail }: GroupCardProps) {
  const members = useMemo(() => membersOf(profile), [profile]);
  const shown = members.slice(0, 4);
  const pages = Math.max(1, ...shown.map((m) => m.photos.length || 1));
  const [page, setPage] = useState(0);
  const facts = groupFacts(profile);
  const place = placeOfGroup(profile);
  const open = () => onToggleDetail?.(true, { hideActions: true });

  // A new group starts at the first photos.
  useEffect(() => setPage(0), [profile.id]);

  const photoOf = (photos: string[]) =>
    photos.length ? photos[Math.min(page, photos.length - 1)] : DEFAULT_IMAGES.SWIPE_PLACEHOLDER;
  const rows = shown.length <= 2 ? [shown] : [shown.slice(0, 2), shown.slice(2)];

  return (
    <View style={styles.card} collapsable={false}>
      <View style={styles.grid}>
        {rows.map((row, r) => (
          <View key={r} style={styles.gridRow}>
            {row.map((m) => (
              <Image key={m.id} source={getImageSource(photoOf(m.photos))} style={styles.gridImage} />
            ))}
          </View>
        ))}
      </View>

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
            accessibilityLabel="Previous photos"
          />
          <TouchableOpacity
            style={styles.half}
            activeOpacity={1}
            onPress={() => setPage((p) => Math.min(pages - 1, p + 1))}
            accessibilityLabel="Next photos"
          />
        </View>
      )}

      <LinearGradient
        colors={['transparent', 'rgba(0,0,0,0.35)', 'rgba(0,0,0,0.85)']}
        locations={[0, 0.35, 1]}
        style={styles.shade}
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
          <View style={styles.nameBlock}>
            <Text style={styles.name} numberOfLines={1}>
              {profile.name}
            </Text>
            <View style={styles.count}>
              <Users size={14} color="#fff" />
              <Text style={styles.countText}>{members.length}</Text>
            </View>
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

        {facts.length > 0 && (
          <View style={styles.chips}>
            {facts.map((f) => (
              <View key={f.key} style={styles.chip}>
                <Text style={styles.chipText} numberOfLines={1}>
                  {f.label}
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
    gap: 10,
  },
  name: {
    flexShrink: 1,
    color: '#fff',
    // A little smaller than a person's name: group names run longer.
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  count: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  countText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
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
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 14,
  },
  chip: {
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
