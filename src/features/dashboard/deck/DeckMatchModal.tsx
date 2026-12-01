/** The match a swipe brought, with a way into the new chat. */
import React from 'react';
import { useNavigation } from '@react-navigation/native';
import MatchModal from '../components/MatchModal';
import { chatApi } from '../../../services/api/chat';
import { useChatStore } from '../../../store/useChatStore';
import type { DeckMatch } from '../hooks/useDeckSwipes';

interface DeckMatchModalProps {
  matchData: DeckMatch;
  setMatchData: (match: DeckMatch) => void;
  userPhoto?: string;
}

export function DeckMatchModal({ matchData, setMatchData, userPhoto }: DeckMatchModalProps) {
  const navigation = useNavigation<any>();

  return (
    <MatchModal
      isVisible={matchData.isVisible}
      onClose={() => setMatchData({ ...matchData, isVisible: false })}
      userPhoto={userPhoto}
      matchedUserPhoto={matchData.matchedUser?.mainPhoto || ''}
      matchedUserName={matchData.isGroup ? matchData.matchedUser?.name || 'Group' : matchData.matchedUser?.name || ''}
      isGroup={matchData.isGroup}
      matchedEntityPhotos={matchData.matchedEntityPhotos}
      onSendMessage={async () => {
        const mData = matchData;
        setMatchData({ ...matchData, isVisible: false });
        if (!mData.matchId) return;
        try {
          const res = await chatApi.getConversationByMatch(mData.matchId);
          const conv = res.data;
          useChatStore.getState().mergePresence([conv]);
          navigation.navigate('ChatDetail', {
            conversationId: conv.id,
            participantName: mData.matchedUser?.name || '',
            participantPhoto: mData.matchedUser?.mainPhoto || '',
            participantId: mData.matchedUserId,
            isVerified: false,
            swiperEntityId: conv.swiper_entity_id,
            type: conv.type,
            avatarUrls: conv.avatar_urls
          });
        } catch (e) {
          console.error('Failed to open chat', e);
        }
      }}
    />
  );
}
