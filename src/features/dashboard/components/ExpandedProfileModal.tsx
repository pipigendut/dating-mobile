import React, { useEffect, useMemo, useState } from 'react';
import { BackHandler, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BadgeCheck } from 'lucide-react-native';

import { Profile } from '../../../shared/types/profile';
import { useUserStore } from '../../../store/useUserStore';
import { useTheme } from '../../../shared/hooks/useTheme';
import { mapPublicProfile } from '../../../utils/userMapper';
import { glass, VERIFIED_BLUE } from '../../../shared/theme/theme';
import { ProfilePhoto, usePhotoViewer } from '../../../shared/components/ProfilePhotos';
import { GroupHeader, HeroPhoto } from './expanded-profile/ProfileHero';
import { Basics, Interests, Section } from './expanded-profile/ProfileSections';
import { MemberTabs } from './expanded-profile/MemberTabs';
import { SafetyLinks } from './expanded-profile/SafetyLinks';
import { ProfileActionBar } from './expanded-profile/ProfileActionBar';
import { PHOTO_WIDTH, styles } from './ExpandedProfileModal.styles';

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
            <MemberTabs members={members} member={member} onSelect={setMember} />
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
            <Interests interests={interests} mine={mine} sharesAny={sharesAny} firstName={firstName} />
          )}

          {photos.slice(2).map((url, i) => (
            <ProfilePhoto key={`${url}-${i}`} url={url} width={PHOTO_WIDTH} onOpen={() => viewer.open(i + 2)} />
          ))}

          {(onReport || onBlock) && (
            <SafetyLinks isGroup={isGroup} name={profile.name} onReport={onReport} onBlock={onBlock} />
          )}
        </View>
      </ScrollView>

      {hasActions && (
        <ProfileActionBar bottom={insets.bottom} onPass={onPass} onCrush={onCrush} onLike={onLike} />
      )}
      {viewer.viewer}
    </View>
  );
}
