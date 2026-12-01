/** Header of a chat: back, the partner's avatar, name and activity (opens their profile), and the more menu. */
import React from 'react';
import { View, Text, TouchableOpacity, Image } from 'react-native';
import { ChevronLeft, MoreHorizontal, CheckCircle2 } from 'lucide-react-native';
import { Colors, VERIFIED_BLUE } from '../../../shared/theme/theme';
import { DEFAULT_IMAGES } from '../../../shared/constants/images';
import { getImageSource } from '../../../shared/utils/image';
import type { Presence } from '../../../utils/presence';
import GroupGridPhoto from '../../dashboard/components/GroupLikeGrid';
import { styles } from './ChatHeader.styles';
import { chatShared } from './chatShared.styles';

interface Props {
  colors: Colors;
  participantName: string;
  participantPhoto?: string;
  isVerified?: boolean;
  type?: string;
  avatarUrls?: string[];
  presence?: Presence;
  otherUserTyping?: string;
  activity: string | null;
  onBack: () => void;
  onViewProfile: () => void;
  onMore: () => void;
}

export function ChatHeader({
  colors,
  participantName,
  participantPhoto,
  isVerified,
  type,
  avatarUrls,
  presence,
  otherUserTyping,
  activity,
  onBack,
  onViewProfile,
  onMore,
}: Props) {
  return (
    <View style={[styles.header, { borderBottomColor: colors.border }]}>
      <TouchableOpacity
        onPress={onBack}
        style={[chatShared.roundButton, styles.headerButton, { backgroundColor: colors.surface }]}
        accessibilityRole="button"
        accessibilityLabel="Back to chats"
      >
        <ChevronLeft color={colors.text} size={24} strokeWidth={2.6} />
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.headerInfo}
        onPress={onViewProfile}
        accessibilityRole="button"
        accessibilityLabel={`View ${participantName}'s profile`}
      >
        <View style={styles.avatarContainer}>
          {type === 'group' && avatarUrls && avatarUrls.length > 0 ? (
            <GroupGridPhoto
              photos={avatarUrls}
              style={[styles.avatar, { backgroundColor: colors.surface2 }]}
            />
          ) : (
            <Image source={getImageSource(participantPhoto, DEFAULT_IMAGES.USER_AVATAR)} style={[styles.avatar, { backgroundColor: colors.surface2 }]} />
          )}
          {presence?.online && (
            <View style={[styles.onlineBadge, { backgroundColor: colors.online, borderColor: colors.background }]} />
          )}
        </View>
        <View style={styles.headerText}>
          <View style={styles.headerNameRow}>
            <Text style={[styles.headerName, { color: colors.text }]} numberOfLines={1}>{participantName}</Text>
            {!!isVerified && (
              <CheckCircle2 size={16} color={colors.white} fill={VERIFIED_BLUE} style={styles.verifiedIcon} accessibilityLabel="Verified" />
            )}
          </View>
          {otherUserTyping === 'typing' ? (
            <Text style={[styles.typingText, { color: colors.textSecondary }]}>typing...</Text>
          ) : activity ? (
            <Text style={[styles.activityText, { color: presence?.online ? colors.online : colors.textSecondary }]}>{activity}</Text>
          ) : null}
        </View>
      </TouchableOpacity>

      <TouchableOpacity
        style={[chatShared.roundButton, styles.headerButton, { backgroundColor: colors.surface }]}
        onPress={onMore}
        accessibilityRole="button"
        accessibilityLabel="More options"
      >
        <MoreHorizontal color={colors.text} size={20} />
      </TouchableOpacity>
    </View>
  );
}
