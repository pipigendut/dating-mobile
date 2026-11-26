import React, { useEffect, useMemo, useState } from 'react';
import { BackHandler, Dimensions, Image, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BadgeCheck, Ban, ChevronDown, Flag, Heart, Languages, MapPin, Ruler, Star, Users, X } from 'lucide-react-native';

import { Profile } from '../../../shared/types/profile';
import { useUserStore } from '../../../store/useUserStore';
import { useTheme } from '../../../shared/hooks/useTheme';
import { DEFAULT_IMAGES } from '../../../shared/constants/images';
import { getImageSource } from '../../../shared/utils/image';
import { mapEntityToProfile } from '../../../utils/userMapper';
import { placeOf } from './profileFacts';

const { width } = Dimensions.get('window');
const GUTTER = 12;
const PHOTO_WIDTH = width - GUTTER * 2;
const PHOTO_HEIGHT = PHOTO_WIDTH * 1.25; // 4:5

interface Props {
  profile: Profile;
  onClose: () => void;
  onLike?: () => void;
  onPass?: () => void;
  onCrush?: () => void;
  showActions?: boolean;
  /** Shows a "Block" button at the end of the profile. */
  onBlock?: () => void;
  /** Opens the report sheet for this profile. */
  onReport?: () => void;
}

/**
 * A profile in full: the photos one under another with what they wrote and
 * their basics in between, so it reads top to bottom. A group shows its
 * members' photos side by side and a tab per member.
 */
export default function ExpandedProfileModal({
  profile,
  onClose,
  onLike,
  onPass,
  onCrush,
  showActions = true,
  onBlock,
  onReport,
}: Props) {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const { userData } = useUserStore();
  const isGroup = profile.type === 'group';
  const members = useMemo(() => profile.members || [], [profile.members]);
  const [member, setMember] = useState(0);

  // A group shows one member's details at a time.
  const person = useMemo(() => {
    if (!isGroup || member >= members.length) return profile;
    return (
      mapEntityToProfile(members[member], { latitude: userData.latitude || 0, longitude: userData.longitude || 0 }) ??
      profile
    );
  }, [isGroup, member, members, profile, userData.latitude, userData.longitude]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => sub.remove();
  }, [onClose]);

  const section = isDark ? colors.surface : '#f4f4f5';
  const photos = isGroup ? [] : (profile.photos ?? []);
  const hasActions = showActions && !!(onLike || onPass || onCrush);
  const ui = { colors, section };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: hasActions ? 130 : insets.bottom + 24 }}
      >
        {isGroup ? (
          <GroupHeader profile={profile} members={members} onClose={onClose} />
        ) : (
          <HeroPhoto profile={profile} onClose={onClose} />
        )}

        {isGroup && members.length > 0 && (
          <View style={[styles.tabs, { backgroundColor: section }]}>
            {members.slice(0, 4).map((m: any, i: number) => {
              const active = i === member;
              return (
                <TouchableOpacity
                  key={m.id ?? i}
                  style={[styles.tab, active && { backgroundColor: colors.background }]}
                  onPress={() => setMember(i)}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: active }}
                >
                  <Text
                    style={[styles.tabText, { color: active ? colors.text : colors.textSecondary }]}
                    numberOfLines={1}
                  >
                    {m.full_name?.split(' ')[0] ?? `Member ${i + 1}`}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {isGroup && (
          <View style={styles.memberHeader}>
            <Text style={[styles.memberName, { color: colors.text }]}>
              {person.name}
              {person.age > 0 && <Text style={styles.memberAge}>  {person.age}</Text>}
            </Text>
            {(person.verifiedAt || person.verified) && <BadgeCheck size={22} color="#fff" fill="#3b82f6" />}
          </View>
        )}

        {/* What they wrote, their basics and interests, with their photos in between. */}
        {!!person.bio && (
          <Section title="About me" {...ui}>
            <Text style={[styles.bio, { color: colors.text }]}>{person.bio}</Text>
          </Section>
        )}

        {photos[1] && <Photo url={photos[1]} />}

        <Basics person={person} {...ui} />

        {photos[2] && <Photo url={photos[2]} />}

        {!!person.interests?.length && (
          <Section title="Interests" {...ui}>
            <View style={styles.chips}>
              {person.interests.map((interest) => (
                <Chip key={interest} label={interest} {...ui} />
              ))}
            </View>
          </Section>
        )}

        {photos.slice(3).map((url, i) => (
          <Photo key={`${url}-${i}`} url={url} />
        ))}

        {(onReport || onBlock) && (
          <View style={styles.safety}>
            {onReport && (
              <TouchableOpacity style={styles.safetyButton} onPress={onReport} accessibilityRole="button">
                <Flag size={16} color={colors.textSecondary} />
                <Text style={[styles.safetyText, { color: colors.textSecondary }]}>
                  {isGroup ? 'Report this group' : `Report ${profile.name || 'this person'}`}
                </Text>
              </TouchableOpacity>
            )}
            {onBlock && (
              <TouchableOpacity style={styles.safetyButton} onPress={onBlock} accessibilityRole="button">
                <Ban size={16} color="#ef4444" />
                <Text style={[styles.safetyText, { color: '#ef4444' }]}>
                  {isGroup ? 'Block this group' : `Block ${profile.name || 'this person'}`}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </ScrollView>

      {hasActions && (
        <View style={[styles.actions, { paddingBottom: Math.max(insets.bottom, 16) }]} pointerEvents="box-none">
          <LinearGradient
            colors={[transparent(colors.background), colors.background]}
            style={StyleSheet.absoluteFill}
            pointerEvents="none"
          />
          <View style={styles.actionRow}>
            {onPass && (
              <TouchableOpacity
                style={[styles.button, styles.passButton, { backgroundColor: colors.surface, borderColor: colors.border }]}
                accessibilityRole="button"
                accessibilityLabel="Pass"
                onPress={onPass}
              >
                <X size={30} color="#ef4444" strokeWidth={3} />
              </TouchableOpacity>
            )}
            {onCrush && (
              <TouchableOpacity
                style={[styles.button, styles.crushButton]}
                accessibilityRole="button"
                accessibilityLabel="Crush"
                onPress={onCrush}
              >
                <Star size={22} color="white" fill="white" />
              </TouchableOpacity>
            )}
            {onLike && (
              <TouchableOpacity
                style={[styles.button, styles.likeButton]}
                accessibilityRole="button"
                accessibilityLabel="Like"
                onPress={onLike}
              >
                <Heart size={30} color="white" fill="white" />
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}
    </View>
  );
}

/** The color fully transparent: "#RRGGBB" or "#RRGGBBAA" → "#RRGGBB00". */
function transparent(hex: string): string {
  return /^#[0-9a-f]{6}/i.test(hex) ? `${hex.slice(0, 7)}00` : 'transparent';
}

type Ui = { colors: ReturnType<typeof useTheme>['colors']; section: string };

function CloseButton({ onClose }: { onClose: () => void }) {
  return (
    <TouchableOpacity style={styles.close} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close profile">
      <ChevronDown size={26} color="#111827" />
    </TouchableOpacity>
  );
}

/** The first photo, with who they are over it, as on the card. */
function HeroPhoto({ profile, onClose }: { profile: Profile; onClose: () => void }) {
  const verified = !!(profile.verifiedAt || profile.verified);
  const place = placeOf(profile);
  return (
    <View style={styles.hero}>
      <Image source={getImageSource(profile.photos?.[0], DEFAULT_IMAGES.SWIPE_PLACEHOLDER)} style={styles.heroImage} />
      <LinearGradient
        colors={['transparent', 'rgba(0,0,0,0.75)']}
        style={styles.heroShade}
        pointerEvents="none"
      />
      <CloseButton onClose={onClose} />
      <View style={styles.heroInfo} pointerEvents="none">
        <View style={styles.heroNameRow}>
          <Text style={styles.heroName} numberOfLines={1}>
            {profile.name}
            {profile.age > 0 && <Text style={styles.heroAge}>  {profile.age}</Text>}
          </Text>
          {verified && <BadgeCheck size={26} color="#fff" fill="#3b82f6" />}
        </View>
        {!!place && (
          <View style={styles.heroPlaceRow}>
            <MapPin size={15} color="rgba(255,255,255,0.9)" />
            <Text style={styles.heroPlace}>{place}</Text>
          </View>
        )}
      </View>
    </View>
  );
}

/** A group: its members' photos side by side, browsed together. */
function GroupHeader({ profile, members, onClose }: { profile: Profile; members: any[]; onClose: () => void }) {
  const [index, setIndex] = useState(0);
  const shown = members.slice(0, 4);
  const pages = Math.max(1, ...shown.map((m) => m.photos?.length || 1));
  const photoOf = (m: any) => {
    const list = m?.photos || [];
    return list.length ? list[Math.min(index, list.length - 1)].url : DEFAULT_IMAGES.SWIPE_PLACEHOLDER;
  };
  const rows = shown.length <= 2 ? [shown] : [shown.slice(0, 2), shown.slice(2)];

  return (
    <View style={styles.hero}>
      <View style={styles.grid}>
        {rows.map((row, r) => (
          <View key={r} style={styles.gridRow}>
            {row.map((m: any, i: number) => (
              <Image key={m.id ?? i} source={getImageSource(photoOf(m))} style={styles.gridImage} />
            ))}
          </View>
        ))}
      </View>
      {pages > 1 && (
        <View style={styles.browse}>
          <TouchableOpacity style={styles.half} activeOpacity={1} onPress={() => setIndex((p) => Math.max(0, p - 1))} />
          <TouchableOpacity
            style={styles.half}
            activeOpacity={1}
            onPress={() => setIndex((p) => Math.min(pages - 1, p + 1))}
          />
        </View>
      )}
      <LinearGradient colors={['transparent', 'rgba(0,0,0,0.75)']} style={styles.heroShade} pointerEvents="none" />
      <CloseButton onClose={onClose} />
      <View style={styles.heroInfo} pointerEvents="none">
        <View style={styles.heroNameRow}>
          <Text style={styles.heroName} numberOfLines={1}>
            {profile.name}
          </Text>
          <View style={styles.memberCount}>
            <Users size={14} color="#fff" />
            <Text style={styles.memberCountText}>{members.length}</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

function Photo({ url }: { url: string }) {
  return <Image source={getImageSource(url)} style={styles.photo} />;
}

function Section({ title, children, colors, section }: Ui & { title: string; children: React.ReactNode }) {
  return (
    <View style={[styles.section, { backgroundColor: section }]}>
      <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>{title}</Text>
      {children}
    </View>
  );
}

function Chip({ label, icon, colors }: Ui & { label: string; icon?: React.ReactNode }) {
  return (
    <View style={[styles.chip, { backgroundColor: colors.background, borderColor: colors.border }]}>
      {icon}
      <Text style={[styles.chipText, { color: colors.text }]}>{label}</Text>
    </View>
  );
}

/** Where they are, what they look for, height and languages. */
function Basics({ person, ...ui }: Ui & { person: Profile }) {
  const { colors } = ui;
  const looking = [person.relationshipType, ...(person.lookingFor ?? [])].filter(
    (v, i, all): v is string => !!v && all.indexOf(v) === i
  );
  const place = placeOf(person);
  const icon = (Icon: typeof Heart) => <Icon size={15} color={colors.textSecondary} />;
  const items = [
    ...looking.map((l) => ({ key: `looking-${l}`, label: l, icon: icon(Heart) })),
    ...(person.height > 0 ? [{ key: 'height', label: `${person.height} cm`, icon: icon(Ruler) }] : []),
    ...(place ? [{ key: 'place', label: place, icon: icon(MapPin) }] : []),
    ...(person.languages ?? []).map((l) => ({ key: `language-${l}`, label: l, icon: icon(Languages) })),
  ];
  if (items.length === 0) return null;
  return (
    <Section title="Basics" {...ui}>
      <View style={styles.chips}>
        {items.map((item) => (
          <Chip key={item.key} label={item.label} icon={item.icon} {...ui} />
        ))}
      </View>
    </Section>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 100, // above the deck
  },
  hero: {
    marginHorizontal: GUTTER,
    height: PHOTO_HEIGHT,
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: '#1f2937',
  },
  heroImage: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  heroShade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '40%',
  },
  heroInfo: {
    position: 'absolute',
    left: 20,
    right: 20,
    bottom: 20,
  },
  heroNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  heroName: {
    flexShrink: 1,
    color: '#fff',
    fontSize: 30,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  heroAge: {
    fontSize: 26,
    fontWeight: '400',
  },
  heroPlaceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 4,
  },
  heroPlace: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 15,
    fontWeight: '500',
  },
  close: {
    position: 'absolute',
    top: 14,
    right: 14,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  grid: {
    flex: 1,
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
  browse: {
    ...StyleSheet.absoluteFillObject,
    flexDirection: 'row',
  },
  half: {
    flex: 1,
  },
  memberCount: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  memberCountText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
  },
  tabs: {
    flexDirection: 'row',
    marginHorizontal: GUTTER,
    marginTop: 12,
    padding: 4,
    borderRadius: 14,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '700',
  },
  memberHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: GUTTER + 8,
    marginTop: 16,
  },
  memberName: {
    fontSize: 24,
    fontWeight: '800',
  },
  memberAge: {
    fontWeight: '400',
  },
  section: {
    marginHorizontal: GUTTER,
    marginTop: 12,
    padding: 18,
    borderRadius: 20,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 10,
  },
  bio: {
    fontSize: 17,
    lineHeight: 25,
  },
  photo: {
    width: PHOTO_WIDTH,
    height: PHOTO_HEIGHT,
    marginHorizontal: GUTTER,
    marginTop: 12,
    borderRadius: 24,
    backgroundColor: '#1f2937',
    resizeMode: 'cover',
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  chipText: {
    fontSize: 14,
    fontWeight: '600',
  },
  safety: {
    marginTop: 20,
    alignItems: 'center',
  },
  safetyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 12,
  },
  safetyText: {
    fontSize: 15,
    fontWeight: '600',
  },
  actions: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingTop: 36,
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 20,
  },
  button: {
    borderRadius: 999,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
  },
  passButton: {
    width: 62,
    height: 62,
    borderWidth: 1,
  },
  crushButton: {
    width: 50,
    height: 50,
    backgroundColor: '#3b82f6',
  },
  likeButton: {
    width: 62,
    height: 62,
    backgroundColor: '#ef4444',
  },
});
