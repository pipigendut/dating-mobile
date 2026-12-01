/** The chat's "more" menu and its unmatch, block, unblock and report flows. */
import { useState } from 'react';
import { Platform } from 'react-native';
import { useChatStore } from '../../../store/useChatStore';
import { useReportStore } from '../../../store/useReportStore';
import { useBlock, useUnblock } from '../../../services/api/block';
import { showAlert } from '../../../shared/alert/showAlert';

interface Params {
  conversationId: string;
  participantId?: string;
  participantName?: string;
  swiperEntityId?: string;
  isGroup: boolean;
  navigation: any;
}

export function useChatModeration({ conversationId, participantId, participantName, swiperEntityId, isGroup, navigation }: Params) {
  const [showActionSheet, setShowActionSheet] = useState(false);
  const unmatchUser = useChatStore((state) => state.unmatchUser);
  const setConversationBlock = useChatStore((state) => state.setConversationBlock);
  const blockMutation = useBlock();
  const unblockMutation = useUnblock();

  const handleMore = () => {
    setShowActionSheet(true);
  };

  const handleUnmatch = () => {
    setShowActionSheet(false);
    if (!participantId || !conversationId) {
      return;
    }

    showAlert(
      'Unmatch User',
      'Are you sure you want to unmatch? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Unmatch',
          style: 'destructive',
          onPress: async () => {
            try {
              await unmatchUser(participantId, conversationId, swiperEntityId);
              navigation.goBack();
            } catch {
              showAlert('Error', 'Failed to unmatch user. Please try again later.');
            }
          }
        }
      ]
    );
  };

  const handleBlock = () => {
    setShowActionSheet(false);
    if (!participantId) return;
    const what = isGroup ? 'this group' : participantName || 'this person';
    showAlert(
      isGroup ? 'Block Group' : 'Block User',
      `You and ${what} will no longer see each other. This chat stays, but nobody can send new messages. You can unblock in Settings.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Block',
          style: 'destructive',
          onPress: async () => {
            try {
              await blockMutation.mutateAsync(participantId);
              setConversationBlock(conversationId, true, true);
            } catch {
              showAlert('Error', 'Failed to block. Please try again later.');
            }
          },
        },
      ]
    );
  };

  const openReport = useReportStore((state) => state.open);

  const handleReport = () => {
    setShowActionSheet(false);
    if (!participantId) return;
    // iOS cannot show a modal while another one is still closing.
    setTimeout(
      () =>
        openReport({
          entityId: participantId,
          name: participantName,
          isGroup,
          conversationId,
          onBlocked: () => setConversationBlock(conversationId, true, true),
        }),
      Platform.OS === 'ios' ? 400 : 0
    );
  };

  const handleUnblock = async () => {
    setShowActionSheet(false);
    if (!participantId) return;
    try {
      await unblockMutation.mutateAsync(participantId);
      setConversationBlock(conversationId, false, false);
    } catch {
      showAlert('Error', 'Failed to unblock. Please try again later.');
    }
  };

  return {
    showActionSheet,
    setShowActionSheet,
    isUnblocking: unblockMutation.isPending,
    handleMore,
    handleUnmatch,
    handleBlock,
    handleReport,
    handleUnblock,
  };
}
