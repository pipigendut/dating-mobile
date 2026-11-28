import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, ScrollView, Image, ActivityIndicator, Modal, Share, KeyboardAvoidingView, Platform, RefreshControl } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { ChevronLeft, Users, Plus, Check, X, Share2, Crown, LogOut, Trash2 } from 'lucide-react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ScreenLayout } from '../../../shared/components/layout/ScreenLayout';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../../../shared/hooks/useTheme';
import { font, radius } from '../../../shared/theme/theme';
import { DEFAULT_IMAGES } from '../../../shared/constants/images';
import { getImageSource } from '../../../shared/utils/image';
import { useUserStore } from '../../../store/useUserStore';
import { useGroupStore } from '../../../store/useGroupStore';
import { userService } from '../../../services/api/user';
import { groupService } from '../../../services/api/group';
import { EntityResponse } from '../../../shared/types/entity';
import { showAlert } from '../../../shared/alert/showAlert';

export default function GroupManagementScreen() {
  const { colors } = useTheme();
  const navigation = useNavigation<any>();
  const { userData } = useUserStore();
  const queryClient = useQueryClient();

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const { group, setGroup } = useGroupStore();
  const isOwner = group?.created_by === userData?.id;

  // Fetch user group
  const { refetch, isLoading: isLoadingGroup } = useQuery({
    queryKey: ['user-group'],
    queryFn: async () => {
      const data = await userService.getMyGroup();
      setGroup(data);
      return data;
    },
    enabled: !group, // Don't fetch if already in store
  });

  const onRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  // Create Group mutation
  const createGroupMutation = useMutation({
    mutationFn: (name: string) => userService.createGroup(name),
    onSuccess: (data: EntityResponse) => {
      setShowCreateModal(false);
      setGroupName('');
      setGroup(data.group || null);
      queryClient.invalidateQueries({ queryKey: ['user-group'] });
      showAlert(
        '🎉 Group Created!',
        `"${data.group?.name ?? 'Your group'}" is ready. You can now invite friends and swipe as a squad!`,
        [
          { text: 'Got it', style: 'cancel' },
        ]
      );
    },
    onError: (err: any) => {
      showAlert('Error', err?.response?.data?.message || 'Failed to create group');
    },
  });


  // Generate Invite Link mutation
  const inviteLinkMutation = useMutation({
    mutationFn: (groupId: string) => userService.generateInviteLink(groupId),
    onSuccess: async (inviteLink: string) => {
      try {
        await Share.share({
          message: `Join my dating group on Swipee! 🚀\n\nInvite Link: ${inviteLink}`,
          title: 'Swipee Group Invite',
        });
      } catch (error) {
        console.error('Sharing failed', error);
      }
    },
    onError: (err: any) => {
      showAlert('Error', err?.response?.data?.message || 'Failed to generate invite link');
    },
  });
  // Kick Member mutation
  const kickMemberMutation = useMutation({
    mutationFn: (memberId: string) => groupService.kickMember(group!.id, memberId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-group'] });
      refetch();
    },
    onError: (err: any) => {
      showAlert('Error', err?.response?.data?.message || 'Failed to kick member');
    },
  });

  // Leave Group mutation
  const leaveGroupMutation = useMutation({
    mutationFn: () => groupService.leaveGroup(group!.id),
    onSuccess: () => {
      setGroup(null);
      queryClient.invalidateQueries({ queryKey: ['user-group'] });
      navigation.navigate('Home');
    },
    onError: (err: any) => {
      showAlert('Error', err?.response?.data?.message || 'Failed to leave group');
    },
  });

  // Disband Group mutation
  const disbandGroupMutation = useMutation({
    mutationFn: () => groupService.disbandGroup(group!.id),
    onSuccess: () => {
      setGroup(null);
      queryClient.invalidateQueries({ queryKey: ['user-group'] });
      navigation.navigate('Home');
      showAlert('Group Disbanded', 'Your group and all its matches have been removed.');
    },
    onError: (err: any) => {
      showAlert('Error', err?.response?.data?.message || 'Failed to disband group');
    },
  });


  const handleKick = (memberId: string, memberName: string) => {
    showAlert(
      'Kick Member',
      `Are you sure you want to remove ${memberName} from the group?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Remove', style: 'destructive', onPress: () => kickMemberMutation.mutate(memberId) }
      ]
    );
  };

  const handleLeave = () => {
    showAlert(
      'Leave Group',
      `Are you sure you want to leave this group? You won't be able to undo this.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Leave', style: 'destructive', onPress: () => leaveGroupMutation.mutate() }
      ]
    );
  };

  const handleDisband = () => {
    showAlert(
      'Disband Group',
      `Are you sure? This will delete the group, along with all its matches and active conversations forever.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Disband', style: 'destructive', onPress: () => disbandGroupMutation.mutate() }
      ]
    );
  };
  const footerBusy = isOwner ? inviteLinkMutation.isPending : leaveGroupMutation.isPending;
  const canCreate = groupName.trim().length > 0;

  return (
    <ScreenLayout>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={[styles.roundButton, { backgroundColor: colors.surface }]}
          accessibilityRole="button"
          accessibilityLabel="Back to profile"
        >
          <ChevronLeft color={colors.text} size={24} strokeWidth={2.6} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]} accessibilityRole="header">Group Management</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, group && styles.contentWithFooter]}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} tintColor={colors.primary} />
        }
      >
        <Text style={[styles.label, styles.sectionLabel, { color: colors.textSecondary }]}>Your group</Text>

        {isLoadingGroup ? (
          <ActivityIndicator size="small" color={colors.primary} style={styles.loader} />
        ) : !group ? (
          <TouchableOpacity
            style={[styles.card, styles.createCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
            onPress={() => setShowCreateModal(true)}
            accessibilityRole="button"
            accessibilityLabel="Start a New Group"
          >
            <View style={[styles.iconTile, { backgroundColor: colors.primarySoft }]}>
              <Plus size={24} color={colors.primaryText} strokeWidth={2.4} />
            </View>
            <View style={styles.flexText}>
              <Text style={[styles.groupName, { color: colors.text }]}>Start a New Group</Text>
              <Text style={[styles.mutedText, { color: colors.textSecondary }]}>
                Create a group to swipe and match as a squad
              </Text>
            </View>
          </TouchableOpacity>
        ) : (
          <View style={[styles.card, styles.groupCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.groupCardHeader}>
              <View style={[styles.iconTile, { backgroundColor: colors.primarySoft }]}>
                <Users size={22} color={colors.primaryText} />
              </View>
              <View style={styles.groupInfo}>
                <Text style={[styles.groupName, { color: colors.text }]} numberOfLines={2}>{group.name}</Text>
                {group.created_by === userData.id && (
                  <View style={[styles.ownerBadge, { backgroundColor: colors.amber + '24' }]}>
                    <Crown size={12} color={colors.amber} fill={colors.amber} />
                    <Text style={[styles.ownerBadgeText, { color: colors.amber }]}>Owner</Text>
                  </View>
                )}
              </View>
              {isOwner && (
                <TouchableOpacity
                  style={[styles.roundButton, { backgroundColor: colors.primarySoft }]}
                  onPress={handleDisband}
                  disabled={disbandGroupMutation.isPending}
                  accessibilityRole="button"
                  accessibilityLabel="Disband group"
                  accessibilityState={{ disabled: disbandGroupMutation.isPending, busy: disbandGroupMutation.isPending }}
                >
                  {disbandGroupMutation.isPending ? (
                    <ActivityIndicator size="small" color={colors.primaryText} />
                  ) : (
                    <Trash2 size={19} color={colors.primaryText} strokeWidth={2.2} />
                  )}
                </TouchableOpacity>
              )}
            </View>

            <View style={[styles.divider, { backgroundColor: colors.border }]} />

            <Text style={[styles.membersTitle, { color: colors.text }]}>Members ({group.members?.length || 0})</Text>
            {group.members?.map((member: any) => (
              <View key={member.id} style={styles.memberRow}>
                <Image
                  source={getImageSource(member.photos?.[0]?.url, DEFAULT_IMAGES.USER_AVATAR)}
                  style={[styles.memberAvatar, { backgroundColor: colors.surface2 }]}
                />
                <Text style={[styles.memberName, { color: colors.text }]} numberOfLines={1}>
                  {member.full_name}
                  {member.id === userData.id && (
                    <Text style={[styles.memberYou, { color: colors.textSecondary }]}> (You)</Text>
                  )}
                </Text>
                {member.id === group.created_by ? (
                  <View style={styles.memberAction}>
                    <Crown size={20} color={colors.amber} fill={colors.amber} accessibilityLabel="Owner" />
                  </View>
                ) : isOwner && member.id !== userData.id ? (
                  <TouchableOpacity
                    style={[styles.memberAction, { backgroundColor: colors.surface2 }]}
                    hitSlop={4}
                    onPress={() => handleKick(member.id, member.full_name)}
                    disabled={kickMemberMutation.isPending}
                    accessibilityRole="button"
                    accessibilityLabel={`Remove ${member.full_name}`}
                  >
                    <X size={16} color={colors.textSecondary} strokeWidth={2.6} />
                  </TouchableOpacity>
                ) : null}
              </View>
            ))}
          </View>
        )}

        <View style={[styles.card, styles.infoCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.label, styles.infoLabel, { color: colors.textSecondary }]}>How groups work</Text>
          {[
            { icon: '🎯', title: 'Unified Swiping', desc: 'Swipe and discover as a group.' },
            { icon: '🤝', title: 'Group Matching', desc: 'Match with other groups or solo users.' },
            { icon: '💬', title: 'Group Messages', desc: 'All group members can see conversations.' },
          ].map((item) => (
            <View key={item.title} style={styles.infoRow}>
              <View style={[styles.infoEmoji, { backgroundColor: colors.surface2 }]}>
                <Text style={styles.infoEmojiText}>{item.icon}</Text>
              </View>
              <View style={styles.flexText}>
                <Text style={[styles.infoTitle, { color: colors.text }]}>{item.title}</Text>
                <Text style={[styles.mutedText, { color: colors.textSecondary }]}>{item.desc}</Text>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>

      {group && (
        <LinearGradient
          colors={[colors.background + '00', colors.background, colors.background]}
          locations={[0, 0.4, 1]}
          style={styles.footer}
          pointerEvents="box-none"
        >
          <TouchableOpacity
            style={[styles.footerButton, { backgroundColor: colors.primary, shadowColor: colors.primary }]}
            onPress={isOwner ? () => inviteLinkMutation.mutate(group.id) : handleLeave}
            disabled={footerBusy}
            accessibilityRole="button"
            accessibilityLabel={isOwner ? `Invite to ${group.name}` : 'Leave Group'}
            accessibilityState={{ disabled: footerBusy, busy: footerBusy }}
          >
            {footerBusy ? (
              <ActivityIndicator size="small" color={colors.white} />
            ) : isOwner ? (
              <>
                <Share2 size={19} color={colors.white} strokeWidth={2.2} />
                <Text style={[styles.footerButtonText, { color: colors.white }]} numberOfLines={1}>
                  Invite to {group.name}
                </Text>
              </>
            ) : (
              <>
                <LogOut size={19} color={colors.white} strokeWidth={2.2} />
                <Text style={[styles.footerButtonText, { color: colors.white }]}>Leave Group</Text>
              </>
            )}
          </TouchableOpacity>
        </LinearGradient>
      )}

      <Modal visible={showCreateModal} transparent animationType="slide" onRequestClose={() => setShowCreateModal(false)}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <TouchableOpacity
            style={styles.flex}
            activeOpacity={1}
            onPress={() => setShowCreateModal(false)}
            accessibilityRole="button"
            accessibilityLabel="Close"
          />
          <View style={[styles.modalSheet, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={[styles.modalHandle, { backgroundColor: colors.surface2 }]} />
            <View style={[styles.modalIcon, { backgroundColor: colors.primarySoft }]}>
              <Users size={24} color={colors.primaryText} />
            </View>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Name Your Group</Text>
            <Text style={[styles.modalSub, { color: colors.textSecondary }]}>
              Choose a fun name that represents your squad!
            </Text>
            <TextInput
              style={[styles.textInput, { backgroundColor: colors.surface2, color: colors.text, borderColor: colors.border }]}
              placeholder="e.g. The Adventure Squad"
              placeholderTextColor={colors.textSecondary}
              value={groupName}
              onChangeText={setGroupName}
              maxLength={50}
              autoFocus
              accessibilityLabel="Group name"
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: colors.surface2, borderColor: colors.border, borderWidth: 1 }]}
                onPress={() => setShowCreateModal(false)}
                accessibilityRole="button"
              >
                <X size={18} color={colors.text} />
                <Text style={[styles.modalBtnText, { color: colors.text }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.modalBtn,
                  canCreate
                    ? { backgroundColor: colors.primary, shadowColor: colors.primary, ...styles.redShadow }
                    : { backgroundColor: colors.surface2 },
                ]}
                onPress={() => groupName.trim() && createGroupMutation.mutate(groupName.trim())}
                disabled={!groupName.trim() || createGroupMutation.isPending}
                accessibilityRole="button"
                accessibilityState={{ disabled: !canCreate || createGroupMutation.isPending, busy: createGroupMutation.isPending }}
              >
                {createGroupMutation.isPending ? (
                  <ActivityIndicator size="small" color={colors.white} />
                ) : (
                  <>
                    <Check size={18} color={canCreate ? colors.white : colors.textSecondary} strokeWidth={2.6} />
                    <Text style={[styles.modalBtnText, { color: canCreate ? colors.white : colors.textSecondary }]}>Create</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingTop: 14,
    paddingBottom: 12,
    paddingHorizontal: 12,
  },
  roundButton: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    ...font('extrabold', 17),
    flex: 1,
    textAlign: 'center',
  },
  headerSpacer: { width: 44 },
  content: {
    paddingTop: 8,
    paddingHorizontal: 10,
    paddingBottom: 40,
    gap: 10,
  },
  contentWithFooter: { paddingBottom: 120 },
  label: {
    ...font('bold', 12),
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  sectionLabel: {
    marginTop: 4,
    marginHorizontal: 8,
  },
  loader: { marginVertical: 20 },
  card: {
    borderWidth: 1,
    borderRadius: radius.section,
  },
  createCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
  },
  groupCard: { padding: 6 },
  groupCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 10,
  },
  iconTile: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  groupInfo: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  groupName: {
    ...font('extrabold', 17),
  },
  ownerBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: 22,
    paddingHorizontal: 8,
    borderRadius: radius.pill,
  },
  ownerBadgeText: {
    ...font('extrabold', 11),
  },
  divider: {
    height: 1,
    marginHorizontal: 10,
  },
  membersTitle: {
    ...font('extrabold', 14),
    marginTop: 12,
    marginHorizontal: 10,
    marginBottom: 2,
  },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 10,
  },
  memberAvatar: {
    width: 46,
    height: 46,
    borderRadius: radius.pill,
  },
  memberName: {
    ...font('bold', 15),
    flex: 1,
  },
  memberYou: {
    ...font('semibold', 15),
  },
  memberAction: {
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoCard: {
    paddingTop: 14,
    paddingHorizontal: 14,
    paddingBottom: 6,
  },
  infoLabel: {
    marginHorizontal: 4,
    marginBottom: 4,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
    paddingVertical: 10,
    paddingHorizontal: 4,
  },
  infoEmoji: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoEmojiText: { fontSize: 20 },
  flexText: {
    flex: 1,
    gap: 2,
  },
  infoTitle: {
    ...font('extrabold', 15),
  },
  mutedText: {
    ...font('regular', 13, 18),
  },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingTop: 24,
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  footerButton: {
    height: 54,
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 20,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 20,
    elevation: 6,
  },
  footerButtonText: {
    ...font('extrabold', 15),
    flexShrink: 1,
  },
  redShadow: {
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 20,
    elevation: 6,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    borderTopLeftRadius: radius.card,
    borderTopRightRadius: radius.card,
    borderWidth: 1,
    borderBottomWidth: 0,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 32,
  },
  modalHandle: {
    width: 40,
    height: 5,
    borderRadius: radius.pill,
    alignSelf: 'center',
    marginBottom: 20,
  },
  modalIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  modalTitle: {
    ...font('extrabold', 22, 28),
    letterSpacing: -0.3,
    marginBottom: 6,
  },
  modalSub: {
    ...font('regular', 14, 20),
    marginBottom: 20,
  },
  textInput: {
    ...font('semibold', 15),
    height: 50,
    borderRadius: radius.control,
    paddingHorizontal: 14,
    borderWidth: 1,
    marginBottom: 20,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
  },
  modalBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 50,
    borderRadius: radius.pill,
    gap: 8,
  },
  modalBtnText: {
    ...font('extrabold', 15),
  },
});
