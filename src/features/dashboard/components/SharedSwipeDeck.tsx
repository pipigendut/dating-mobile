import React, { useCallback, useRef } from 'react';
import { View } from 'react-native';
import { Profile } from '../../../shared/types/profile';
import ExpandedProfileModal from './ExpandedProfileModal';
import { useConfirmBlock } from '../../../shared/hooks/useConfirmBlock';
import { useReportStore } from '../../../store/useReportStore';
import { useUserStore } from '../../../store/useUserStore';
import { CARD_TOP, SwipeDeck, SwipeDeckHandle } from '../deck/SwipeDeck';
import { useCandidateQueue } from '../deck/useCandidateQueue';
import { DeckEmptyState } from '../deck/DeckEmptyState';
import { DeckActions } from '../deck/DeckActions';
import { DeckMatchModal } from '../deck/DeckMatchModal';
import { useDeckSwipes } from '../hooks/useDeckSwipes';
import { useTabBarSpace } from '../../../app/navigation/FloatingTabBar';
import { styles } from './SharedSwipeDeck.styles';

export interface SharedSwipeDeckProps {
  swiperEntityId?: string;
  /** Fetches one batch of candidates; the deck asks again before it runs low. */
  fetchBatch: () => Promise<Profile[]>;
  /** Changing it starts a new deck (other filters). Location updates do not. */
  resetKey: string;
  /** Something else is still loading (e.g. the user's group). */
  isPreparing?: boolean;
  /** Also run on Refresh (e.g. reload the group). */
  onRefresh?: () => void;
  emptyMessage: string;
  emptySubtitle: string;
  isDetailMode: boolean;
  setIsDetailMode: (mode: boolean) => void;
  /** Opens the plans (rewind is part of a subscription). */
  onOpenSubscription?: () => void;
  /** The screen's controls, drawn over the top of the card (or of the empty deck). */
  header?: (onPhoto: boolean) => React.ReactNode;
  renderCard: (
    card: Profile,
    onToggleDetail: (mode: boolean) => void,
    height: number
  ) => React.ReactNode | null;
}

export default function SharedSwipeDeck({
  swiperEntityId,
  fetchBatch,
  resetKey,
  isPreparing,
  onRefresh,
  emptyMessage,
  emptySubtitle,
  isDetailMode,
  setIsDetailMode,
  onOpenSubscription,
  header,
  renderCard,
}: SharedSwipeDeckProps) {
  const deckRef = useRef<SwipeDeckHandle>(null);
  
  const [selectedProfile, setSelectedProfile] = React.useState<Profile | null>(null);

  const { userData } = useUserStore();
  const tabBarSpace = useTabBarSpace();
  const [deckHeight, setDeckHeight] = React.useState(0);
  const userPhoto = (userData.photos?.find(p => p.isMain) || userData.photos?.[0])?.url;

  const photoOf = useCallback((p: Profile) => p.mainPhoto || p.photos?.[0], []);
  const deck = useCandidateQueue<Profile>({
    fetchBatch,
    resetKey: `${swiperEntityId ?? ''}|${resetKey}`,
    enabled: !!swiperEntityId && !isPreparing,
    photoOf,
  });
  const profiles = deck.queue;

  const {
    matchData,
    setMatchData,
    lastWasPass,
    rewinding,
    canRewind,
    handleRefresh,
    handleSwiped,
    handleRewind,
  } = useDeckSwipes({ swiperEntityId, deck, onRefresh, onOpenSubscription, setIsDetailMode });

  const confirmBlock = useConfirmBlock();
  const openReport = useReportStore(state => state.open);

  // A blocked profile leaves the deck without recording a swipe (which the
  // server would refuse after the block anyway).
  const dropBlocked = (profile: Profile) => {
    setIsDetailMode(false);
    deck.take(profile.id);
  };
  const handleBlock = (profile: Profile) => confirmBlock(profile, () => dropBlocked(profile));
  const handleReport = (profile: Profile) =>
    openReport({
      entityId: profile.id,
      name: profile.name,
      isGroup: profile.type === 'group',
      onBlocked: () => dropBlocked(profile),
    });

  const toggleDetail = (card: Profile, mode: boolean) => {
    setSelectedProfile(card);
    setIsDetailMode(mode);
  };

  // Choosing from the open profile swipes the card and goes back to the deck.
  const chooseInDetail = (direction: 'left' | 'right' | 'top') => {
    deckRef.current?.swipe(direction);
    setIsDetailMode(false);
  };

  const top = profiles[0];

  return (
    <View style={styles.container}>
      <View
        style={[styles.swiperContainer, { marginBottom: tabBarSpace }]}
        onLayout={(e) => setDeckHeight(e.nativeEvent.layout.height)}
      >
        {profiles.length === 0 ? (
          <DeckEmptyState
            loading={!!(isPreparing || deck.loading || (!deck.exhausted && !deck.error && !!swiperEntityId))}
            error={deck.error}
            emptyMessage={emptyMessage}
            emptySubtitle={emptySubtitle}
            lastWasPass={lastWasPass}
            rewinding={rewinding}
            canRewind={canRewind}
            onRewind={handleRewind}
            onRefresh={handleRefresh}
          />
        ) : deckHeight > 0 ? (
          <SwipeDeck
            ref={deckRef}
            cards={profiles}
            disabled={isDetailMode}
            onSwiped={handleSwiped}
            renderCard={(card) =>
              renderCard(card, (mode) => toggleDetail(card, mode), deckHeight - CARD_TOP)
            }
          />
        ) : null}
      </View>

      {header && !isDetailMode && (
        <View style={styles.header} pointerEvents="box-none">
          {header(profiles.length > 0)}
        </View>
      )}
      {isDetailMode && selectedProfile && (
        <ExpandedProfileModal
          profile={selectedProfile}
          onClose={() => setIsDetailMode(false)}
          onLike={() => chooseInDetail('right')}
          onPass={() => chooseInDetail('left')}
          onCrush={() => chooseInDetail('top')}
          onBlock={() => handleBlock(selectedProfile)}
          onReport={() => handleReport(selectedProfile)}
        />
      )}

      {matchData.isVisible && matchData.matchedUser && (
        <DeckMatchModal matchData={matchData} setMatchData={setMatchData} userPhoto={userPhoto} />
      )}

      {/* The choices, over the bottom of the card; they stay while the card is swiped away.
          An open profile has its own. */}
      {top && !isDetailMode && (
        <DeckActions
          top={top}
          tabBarSpace={tabBarSpace}
          canRewind={canRewind}
          lastWasPass={lastWasPass}
          rewinding={rewinding}
          onRewind={handleRewind}
          onSwipe={(direction) => deckRef.current?.swipe(direction)}
          onOpen={() => toggleDetail(top, true)}
        />
      )}
    </View>
  );
}
