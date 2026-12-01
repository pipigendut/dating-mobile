/** Group Management data: the user's group, pull to refresh, and create, invite, kick, leave and disband. */
import { useState } from 'react';
import { Share } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useUserStore } from '../../../store/useUserStore';
import { useGroupStore } from '../../../store/useGroupStore';
import { userService } from '../../../services/api/user';
import { groupService } from '../../../services/api/group';
import { showAlert } from '../../../shared/alert/showAlert';

export function useGroupManagement() {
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
    onSuccess: (group) => {
      setShowCreateModal(false);
      setGroupName('');
      setGroup(group);
      queryClient.invalidateQueries({ queryKey: ['user-group'] });
      showAlert(
        '🎉 Group Created!',
        `"${group.name}" is ready. You can now invite friends and swipe as a squad!`,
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

  return {
    userData,
    group,
    isOwner,
    isLoadingGroup,
    refreshing,
    onRefresh,
    showCreateModal,
    setShowCreateModal,
    groupName,
    setGroupName,
    createGroupMutation,
    inviteLinkMutation,
    kickMemberMutation,
    disbandGroupMutation,
    handleKick,
    handleLeave,
    handleDisband,
    footerBusy,
  };
}
