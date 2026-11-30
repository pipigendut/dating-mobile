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
import { mapPublicProfile } from '../../../utils/userMapper';
import type { PublicProfile } from '../../../shared/types/entity';
import { font, glass, radius, VERIFIED_BLUE } from '../../../shared/theme/theme';
import { GlassButton, GlassChip } from '../../../shared/components/ui/Glass';
import { placeOf } from './profileFacts';
import { ProfilePhoto, usePhotoViewer } from '../../../shared/components/ProfilePhotos';

const { width, height: screenHeight } = Dimensions.get('window');
const GUTTER = 10;
const HERO_HEIGHT = Math.min(600, screenHeight * 0.72);
const PHOTO_WIDTH = width - GUTTER * 2;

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
 * their basics in between, so it reads top to bottom; a tap on any photo opens
 * it full screen to zoom. A group shows its members' photos side by side and a
 * tab per member.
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
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { userData } = useUserStore();
  const isGroup = profile.type === 'group';
  const members = useMemo(() => profile.members || [], [profile.members]);
  const [member, setMember] = useState(0);

  // A group shows one member's details at a time.
  const person = useMemo(() => {
    if (!isGroup || member >= members.length) return profile;
    return mapPublicProfile(members[member]);
  }, [isGroup, member, members, profile]);

  // Profile interests are labelled "icon name", the same way as built here.
  const mine = useMemo(
    () => new Set((userData.interests ?? []).map((i) => `${i.icon ?? ''} ${i.name}`.trim())),
    [userData.interests]
  );

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => sub.remove();
  }, [onClose]);

  const photos = isGroup ? [] : (profile.photos ?? []);
  const viewer = usePhotoViewer(photos);
  const hasActions = showActions && !!(onLike || onPass || onCrush);
  const interests = [...(person.interests ?? [])].sort((a, b) => Number(mine.has(b)) - Number(mine.has(a)));
  const sharesAny = interests.some((i) => mine.has(i));
  const firstName = person.name?.split(' ')[0];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: hasActions ? 140 : insets.bottom + 24 }}
      >
        {isGroup ? (
          <GroupHeader profile={profile} members={members} onClose={onClose} top={insets.top} />
        ) : (
          <HeroPhoto profile={profile} onClose={onClose} top={insets.top} onOpen={() => viewer.open(0)} />
        )}

        <View style={styles.body}>
          {isGroup && members.length > 0 && (
            <View style={[styles.tabs, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              {members.slice(0, 4).map((m, i) => {
                const active = i === member;
                return (
                  <TouchableOpacity
                    key={m.id ?? i}
                    style={[styles.tab, active && { backgroundColor: colors.surface2 }]}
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
              {person.verified && (
                <BadgeCheck size={22} color={glass.content} fill={VERIFIED_BLUE} accessibilityLabel="Verified" />
              )}
            </View>
          )}

          {/* What they wrote, their basics and interests, with their photos in between. */}
          {!!person.bio && (
            <Section title="About me">
              <Text style={[styles.bio, { color: colors.text }]}>{person.bio}</Text>
            </Section>
          )}

          <Basics person={person} />

          {photos[1] && <ProfilePhoto url={photos[1]} width={PHOTO_WIDTH} onOpen={() => viewer.open(1)} />}

          {interests.length > 0 && (
            <Section title="Interests">
              <View style={styles.chips}>
                {interests.map((interest) =>
                  mine.has(interest) ? (
                    <GlassChip
                      key={interest}
                      label={interest}
                      tone="shared"
                      style={styles.sharedChip}
                      textStyle={styles.sharedChipText}
                    />
                  ) : (
                    <Chip key={interest} label={interest} />
                  )
                )}
              </View>
              {sharesAny && (
                <Text style={[styles.note, { color: colors.textSecondary }]}>
                  {firstName ? `Red ones you share with ${firstName}.` : 'Red ones you share.'}
                </Text>
              )}
            </Section>
          )}

          {photos.slice(2).map((url, i) => (
            <ProfilePhoto key={`${url}-${i}`} url={url} width={PHOTO_WIDTH} onOpen={() => viewer.open(i + 2)} />
          ))}

          {(onReport || onBlock) && (
            <View style={styles.safety}>
              {onReport && (
                <TouchableOpacity
                  style={styles.safetyButton}
                  onPress={onReport}
                  accessibilityRole="button"
                  accessibilityLabel={isGroup ? 'Report this group' : `Report ${profile.name || 'this person'}`}
                >
                  <Flag size={16} color={colors.textSecondary} />
                  <Text style={[styles.reportText, { color: colors.textSecondary }]}>
                    {isGroup ? 'Report this group' : `Report ${profile.name || 'this person'}`}
                  </Text>
                </TouchableOpacity>
              )}
              {onBlock && (
                <TouchableOpacity
                  style={styles.safetyButton}
                  onPress={onBlock}
                  accessibilityRole="button"
                  accessibilityLabel={isGroup ? 'Block this group' : `Block ${profile.name || 'this person'}`}
                >
                  <Ban size={16} color={colors.primaryText} />
                  <Text style={[styles.blockText, { color: colors.primaryText }]}>
                    {isGroup ? 'Block this group' : `Block ${profile.name || 'this person'}`}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          )}
        </View>
      </ScrollView>

      {hasActions && (
        <View style={[styles.actions, { paddingBottom: Math.max(insets.bottom, 16) }]} pointerEvents="box-none">
          <LinearGradient
            colors={[transparent(colors.background), colors.background]}
            locations={[0, 0.55]}
            style={StyleSheet.absoluteFill}
            pointerEvents="none"
          />
          <View style={styles.actionRow}>
            {onPass && (
              <TouchableOpacity
                style={[styles.pill, { backgroundColor: colors.surface2, borderColor: colors.border }]}
                accessibilityRole="button"
                accessibilityLabel="Pass"
                onPress={onPass}
              >
                <X size={28} color={colors.text} strokeWidth={2.8} />
              </TouchableOpacity>
            )}
            {onCrush && (
              <TouchableOpacity
                style={[styles.crush, { backgroundColor: colors.crush, shadowColor: colors.crush }]}
                accessibilityRole="button"
                accessibilityLabel="Crush"
                onPress={onCrush}
              >
                <Star size={21} color={colors.white} fill={colors.white} />
              </TouchableOpacity>
            )}
            {onLike && (
              <TouchableOpacity
                style={[styles.pill, styles.like, { backgroundColor: colors.primary, shadowColor: colors.primary }]}
                accessibilityRole="button"
                accessibilityLabel="Like"
                onPress={onLike}
              >
                <Heart size={28} color={colors.white} fill={colors.white} />
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}
      {viewer.viewer}
    </View>
  );
}

/** The color fully transparent: "#RRGGBB" or "#RRGGBBAA" → "#RRGGBB00". */
function transparent(hex: string): string {
  return /^#[0-9a-f]{6}/i.test(hex) ? `${hex.slice(0, 7)}00` : 'transparent';
}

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
function HeroPhoto({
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
function GroupHeader({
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

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.section, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <Text style={[styles.sectionTitle, { color: colors.textSecondary }]} accessibilityRole="header">
        {title}
      </Text>
      {children}
    </View>
  );
}

function Chip({ label, icon }: { label: string; icon?: React.ReactNode }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.chip, { backgroundColor: colors.surface2, borderColor: colors.border }]}>
      {icon}
      <Text style={[styles.chipText, { color: colors.text }]}>{label}</Text>
    </View>
  );
}

/** Where they are, what they look for, height and languages. */
function Basics({ person }: { person: Profile }) {
  const { colors } = useTheme();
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
    <Section title="Basics">
      <View style={styles.chips}>
        {items.map((item) => (
          <Chip key={item.key} label={item.label} icon={item.icon} />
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
    height: HERO_HEIGHT,
    borderBottomLeftRadius: radius.card,
    borderBottomRightRadius: radius.card,
    overflow: 'hidden',
  },
  heroImage: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  shadeTop: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    height: 140,
  },
  shadeBottom: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '45%',
  },
  bars: {
    position: 'absolute',
    left: 20,
    right: 70,
    flexDirection: 'row',
    gap: 4,
  },
  bar: {
    flex: 1,
    height: 3,
    borderRadius: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.4)',
  },
  barActive: {
    backgroundColor: glass.content,
  },
  close: {
    position: 'absolute',
    right: 14,
  },
  heroInfo: {
    position: 'absolute',
    left: 20,
    right: 20,
    bottom: 22,
    gap: 10,
  },
  heroNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  heroName: {
    ...font('extrabold', 34),
    flexShrink: 1,
    color: glass.content,
    letterSpacing: -0.6,
  },
  heroAge: {
    ...font('regular', 30),
    letterSpacing: 0,
  },
  heroChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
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
  body: {
    paddingHorizontal: GUTTER,
    paddingTop: 12,
    gap: 10,
  },
  tabs: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: radius.control,
    borderWidth: 1,
  },
  tab: {
    flex: 1,
    minHeight: 44,
    justifyContent: 'center',
    borderRadius: 12,
    alignItems: 'center',
  },
  tabText: {
    ...font('bold', 14),
  },
  memberHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 8,
    marginTop: 4,
  },
  memberName: {
    ...font('extrabold', 26),
    letterSpacing: -0.4,
  },
  memberAge: {
    ...font('regular', 24),
    letterSpacing: 0,
  },
  section: {
    padding: 18,
    gap: 12,
    borderRadius: radius.section,
    borderWidth: 1,
  },
  sectionTitle: {
    ...font('bold', 12),
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  bio: {
    ...font('semibold', 18, 26),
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
    height: 36,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  chipText: {
    ...font('semibold', 14),
  },
  sharedChip: {
    height: 36,
    paddingHorizontal: 12,
  },
  sharedChipText: {
    ...font('bold', 14),
  },
  note: {
    ...font('medium', 13),
  },
  safety: {
    paddingTop: 6,
    alignItems: 'center',
  },
  safetyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 44,
    paddingHorizontal: 16,
  },
  reportText: {
    ...font('semibold', 15),
  },
  blockText: {
    ...font('bold', 15),
  },
  actions: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingTop: 46,
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 14,
  },
  pill: {
    width: 88,
    height: 58,
    borderRadius: radius.pill,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  like: {
    borderColor: 'rgba(255, 255, 255, 0.3)',
    elevation: 8,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.45,
    shadowRadius: 10,
  },
  crush: {
    width: 50,
    height: 50,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 6,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
  },
});
