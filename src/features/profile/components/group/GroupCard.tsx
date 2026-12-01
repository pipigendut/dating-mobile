/** Group Management card of the user's group: name, owner badge, disband button and the member list. */
import React from 'react';
import { View, Text, TouchableOpacity, Image, ActivityIndicator } from 'react-native';
import { Users, X, Crown, Trash2 } from 'lucide-react-native';
import { useTheme } from '../../../../shared/hooks/useTheme';
import { DEFAULT_IMAGES } from '../../../../shared/constants/images';
import { getImageSource } from '../../../../shared/utils/image';
import { GroupResponse } from '../../../../shared/types/entity';
import { styles as screenStyles } from '../../screens/GroupManagementScreen.styles';
import { styles } from './GroupCard.styles';

interface GroupCardProps {
  group: GroupResponse;
  userId: string;
  isOwner: boolean;
  onDisband: () => void;
  isDisbanding: boolean;
  onKick: (memberId: string, memberName: string) => void;
  isKicking: boolean;
}

export function GroupCard({ group, userId, isOwner, onDisband, isDisbanding, onKick, isKicking }: GroupCardProps) {
  const { colors } = useTheme();

  return (
    <View style={[screenStyles.card, styles.groupCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.groupCardHeader}>
        <View style={[screenStyles.iconTile, { backgroundColor: colors.primarySoft }]}>
          <Users size={22} color={colors.primaryText} />
        </View>
        <View style={styles.groupInfo}>
          <Text style={[screenStyles.groupName, { color: colors.text }]} numberOfLines={2}>{group.name}</Text>
          {group.created_by === userId && (
            <View style={[styles.ownerBadge, { backgroundColor: colors.amber + '24' }]}>
              <Crown size={12} color={colors.amber} fill={colors.amber} />
              <Text style={[styles.ownerBadgeText, { color: colors.amber }]}>Owner</Text>
            </View>
          )}
        </View>
        {isOwner && (
          <TouchableOpacity
            style={[screenStyles.roundButton, { backgroundColor: colors.primarySoft }]}
            onPress={onDisband}
            disabled={isDisbanding}
            accessibilityRole="button"
            accessibilityLabel="Disband group"
            accessibilityState={{ disabled: isDisbanding, busy: isDisbanding }}
          >
            {isDisbanding ? (
              <ActivityIndicator size="small" color={colors.primaryText} />
            ) : (
              <Trash2 size={19} color={colors.primaryText} strokeWidth={2.2} />
            )}
          </TouchableOpacity>
        )}
      </View>

      <View style={[styles.divider, { backgroundColor: colors.border }]} />

      <Text style={[styles.membersTitle, { color: colors.text }]}>Members ({group.members?.length || 0})</Text>
      {group.members?.map((member) => (
        <View key={member.id} style={styles.memberRow}>
          <Image
            source={getImageSource(member.photos?.[0]?.url, DEFAULT_IMAGES.USER_AVATAR)}
            style={[styles.memberAvatar, { backgroundColor: colors.surface2 }]}
          />
          <Text style={[styles.memberName, { color: colors.text }]} numberOfLines={1}>
            {member.full_name}
            {member.id === userId && (
              <Text style={[styles.memberYou, { color: colors.textSecondary }]}> (You)</Text>
            )}
          </Text>
          {member.id === group.created_by ? (
            <View style={styles.memberAction}>
              <Crown size={20} color={colors.amber} fill={colors.amber} accessibilityLabel="Owner" />
            </View>
          ) : isOwner && member.id !== userId ? (
            <TouchableOpacity
              style={[styles.memberAction, { backgroundColor: colors.surface2 }]}
              hitSlop={4}
              onPress={() => onKick(member.id, member.full_name)}
              disabled={isKicking}
              accessibilityRole="button"
              accessibilityLabel={`Remove ${member.full_name}`}
            >
              <X size={16} color={colors.textSecondary} strokeWidth={2.6} />
            </TouchableOpacity>
          ) : null}
        </View>
      ))}
    </View>
  );
}
