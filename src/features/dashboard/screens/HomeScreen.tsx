import React, { useState } from 'react';
import {
  View,
  StatusBar,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import UserSwipeDeck from '../components/UserSwipeDeck';
import GroupSwipeDeck from '../components/GroupSwipeDeck';
import FilterModal from '../components/FilterModal';
import BoostModal from '../../profile/components/BoostModal';
import ActivateBoostModal from '../../profile/components/ActivateBoostModal';
import { SubscriptionModal } from '../components/SubscriptionModal';
import { useTheme } from '../../../shared/hooks/useTheme';
import { useMasterStore } from '../../../store/useMasterStore';
import { useUserStore } from '../../../store/useUserStore';
import { useHideTabBar, useTabBarSpace } from '../../../app/navigation/FloatingTabBar';
import { LocationGate } from '../components/LocationGate';
import { DiscoverHeader } from '../components/home/DiscoverHeader';
import { useLocationGate } from '../hooks/useLocationGate';
import { useDeckFilters } from '../hooks/useDeckFilters';
import { useDiscoverTabs } from '../hooks/useDiscoverTabs';
import { useBoostCheck } from '../hooks/useBoostCheck';
import { useLaunchPushPermission } from '../hooks/useLaunchPushPermission';
import HiddenFromSwipe from '../components/HiddenFromSwipe';
import { styles } from './HomeScreen.styles';

/** Discover for people in Swipe; a card to turn it on for those hidden from it. */
export default function HomeScreen() {
  const hidden = useUserStore((s) => s.userData.showInSwipe === false);
  return hidden ? <HiddenFromSwipe title="Discover" opensEvents /> : <Discover />;
}

function Discover() {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const { fetchMasterData, isLoaded } = useMasterStore();
  const { userData } = useUserStore();
  const [isDetailMode, setIsDetailMode] = useState(false);
  const { activeTab, group, indicatorAnim, trackWidth, setTrackWidth, handleTabPress } = useDiscoverTabs(setIsDetailMode);

  const activeEntityId = activeTab === 'user'
    ? (userData.entityId || userData.id)
    : group?.id;

  const {
    isBoostActive,
    isCheckingBoost,
    handleBoostPress,
    isBoostOpen,
    setIsBoostOpen,
    isActivateBoostOpen,
    setIsActivateBoostOpen,
  } = useBoostCheck(activeEntityId);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  useHideTabBar(isDetailMode);
  // Discovery shows people nearby: no cards until the location is known.
  const location = useLocationGate();
  const tabBarSpace = useTabBarSpace();
  const { filters, filtersReady, applyFilters } = useDeckFilters(userData?.id);
  const [isSubscriptionOpen, setIsSubscriptionOpen] = useState(false);
  const [initialPlan, setInitialPlan] = useState<'plus' | 'premium' | 'ultimate'>('premium');

  React.useEffect(() => {
    if (!isLoaded) {
      fetchMasterData();
    }
  }, [isLoaded]);

  useLaunchPushPermission(userData?.id);

  const renderHeader = (onPhoto: boolean) => (
    <DiscoverHeader
      onPhoto={onPhoto}
      activeTab={activeTab}
      indicatorAnim={indicatorAnim}
      trackWidth={trackWidth}
      setTrackWidth={setTrackWidth}
      onTabPress={handleTabPress}
      onOpenFilters={() => setIsFilterOpen(true)}
      isBoostActive={isBoostActive}
      isCheckingBoost={isCheckingBoost}
      onBoostPress={handleBoostPress}
    />
  );

  const deckProps = {
    filters,
    isDetailMode,
    setIsDetailMode,
    onOpenSubscription: () => setIsSubscriptionOpen(true),
    header: renderHeader,
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={colors.background} />
      {location.status !== 'ready' ? (
        <View
          style={[
            styles.gateCard,
            { backgroundColor: colors.surface, borderColor: colors.border, marginBottom: tabBarSpace },
          ]}
        >
          <View style={styles.gateHeader}>{renderHeader(false)}</View>
          <LocationGate
            status={location.status}
            onAllow={location.allow}
            onRetry={location.retry}
            onOpenSettings={location.openSettings}
          />
        </View>
      ) : !filtersReady ? null : activeTab === 'user' ? (
        <UserSwipeDeck {...deckProps} />
      ) : (
        <GroupSwipeDeck {...deckProps} />
      )}

      <FilterModal
        isOpen={isFilterOpen}
        onClose={() => setIsFilterOpen(false)}
        filters={filters}
        onApply={applyFilters}
        onOpenSubscription={(plan) => {
          setInitialPlan(plan);
          setIsSubscriptionOpen(true);
        }}
      />

      <SubscriptionModal
        isVisible={isSubscriptionOpen}
        onClose={() => setIsSubscriptionOpen(false)}
        initialPlanId={initialPlan}
      />

      <BoostModal
        isOpen={isBoostOpen}
        onClose={() => setIsBoostOpen(false)}
      />

      <ActivateBoostModal
        isOpen={isActivateBoostOpen}
        onClose={() => setIsActivateBoostOpen(false)}
        entityId={activeEntityId!}
        onGetMore={() => {
          setIsActivateBoostOpen(false);
          setIsBoostOpen(true);
        }}
      />
    </View>
  );
}
