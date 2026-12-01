/** The Likes screen's actions: the profile open in full, liking or passing on it, taking back a like, and the match that follows. */
import { useState } from 'react';
import { QueryClient, useMutation } from '@tanstack/react-query';
import { swipeService, SentLikeResponse } from '../../../services/api/swipe';
import { useUserStore } from '../../../store/useUserStore';
import { useConfirmBlock } from '../../../shared/hooks/useConfirmBlock';
import { useReportStore } from '../../../store/useReportStore';
import { Profile } from '../../../shared/types/profile';
import { chatApi } from '../../../services/api/chat';
import { useChatStore } from '../../../store/useChatStore';
import { useHideTabBar } from '../../../app/navigation/FloatingTabBar';

export function useLikeActions(queryClient: QueryClient, navigation: any) {
  // The profile open in full. One that liked you can be answered with a like
  // or a pass; one you already liked (sent) only opens to look at.
  const [selectedProfile, setSelectedProfile] = useState<{ profile: Profile; swiperEntityId: string; sent?: boolean } | null>(null);
  const [isDetailMode, setIsDetailMode] = useState(false);
  useHideTabBar(isDetailMode);
  const confirmBlock = useConfirmBlock();
  const openReport = useReportStore((state) => state.open);
  const [matchData, setMatchData] = useState<{
    matchedUserPhoto: string;
    matchedUserName: string;
    matchedUserId?: string;
    matchId?: string;
    isGroup?: boolean;
    matchedEntityPhotos?: string[];
  } | null>(null);

  const unlikeMutation = useMutation({
    mutationFn: ({ targetEntityId, swiperEntityId }: { targetEntityId: string, swiperEntityId: string }) =>
      swipeService.unlike({
        swiperEntityId: swiperEntityId,
        targetEntityId: targetEntityId
      }),
    onMutate: async ({ targetEntityId }) => {
      await queryClient.cancelQueries({ queryKey: ['likes', 'sent'] });

      // InfiniteQuery stores data as { pages: SentLikeResponse[][], pageParams: [] }
      const previousData = queryClient.getQueryData(['likes', 'sent']);

      queryClient.setQueryData(['likes', 'sent'], (old: any) => {
        if (!old?.pages) return old;
        return {
          ...old,
          pages: old.pages.map((page: SentLikeResponse[]) =>
            page.filter(like => like.entity.id !== targetEntityId)
          ),
        };
      });

      return { previousData };
    },
    onError: (_err: any, _variables: any, context: any) => {
      if (context?.previousData) {
        queryClient.setQueryData(['likes', 'sent'], context.previousData);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['likes', 'sent'] });
    },
  });

  const swipeMutation = useMutation({
    mutationFn: ({ swipedId, direction, swiperEntityId }: { swipedId: string, direction: 'LIKE' | 'PASS' | 'CRUSH', swiperEntityId: string }) =>
      swipeService.swipe(swiperEntityId, swipedId, direction),
    onSuccess: (data, variables) => {
      // Optimistically decrement crush count when a CRUSH swipe succeeds
      if (variables.direction === 'CRUSH') {
        useUserStore.getState().decrementConsumable('crush', 1);
      }
      queryClient.invalidateQueries({ queryKey: ['likes', 'received'] });

      setIsDetailMode(false);

      if (data.is_match && data.matched_entity) {
        const matchedEntity = data.matched_entity;
        const isGroup = matchedEntity.type === 'group';

        setMatchData({
          matchedUserPhoto: matchedEntity.user?.main_photo || '',
          matchedUserName: isGroup ? matchedEntity.group?.name || 'Someone' : matchedEntity.user?.full_name || 'Someone',
          matchedUserId: matchedEntity.id,
          matchId: data.match_id,
          isGroup: isGroup,
          matchedEntityPhotos: matchedEntity.group?.main_photos
        });
      }

      queryClient.invalidateQueries({ queryKey: ['likes'] });
      queryClient.invalidateQueries({ queryKey: ['swipe', 'candidates'] });
    },
  });

  const handleAction = (direction: 'LIKE' | 'PASS' | 'CRUSH') => {
    if (selectedProfile) {
      swipeMutation.mutate({ swipedId: selectedProfile.profile.id, direction, swiperEntityId: selectedProfile.swiperEntityId });
    }
  };

  const sendMessageToMatch = async () => {
    const mData = matchData;
    setMatchData(null);
    if (!mData?.matchId) return;
    try {
      const res = await chatApi.getConversationByMatch(mData.matchId);
      const conv = res.data;
      useChatStore.getState().mergePresence([conv]);
      navigation.navigate('ChatDetail', {
        conversationId: conv.id,
        participantName: mData.matchedUserName,
        participantPhoto: mData.matchedUserPhoto,
        participantId: mData.matchedUserId,
        isVerified: false,
        swiperEntityId: conv.swiper_entity_id,
        type: conv.type,
        avatarUrls: conv.avatar_urls
      });
    } catch (e) {
      console.error('Failed to open chat after match', e);
    }
  };

  return {
    selectedProfile,
    setSelectedProfile,
    isDetailMode,
    setIsDetailMode,
    confirmBlock,
    openReport,
    matchData,
    setMatchData,
    unlikeMutation,
    handleAction,
    sendMessageToMatch,
  };
}
