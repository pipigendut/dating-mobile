import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  StatusBar,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { userService } from '../../../services/api/user';
import { SlidersHorizontal } from 'lucide-react-native';
import UserSwipeDeck from '../components/UserSwipeDeck';
import GroupSwipeDeck from '../components/GroupSwipeDeck';
import FilterModal from '../components/FilterModal';
import BoostModal from '../../profile/components/BoostModal';
import ActivateBoostModal from '../../profile/components/ActivateBoostModal';
import { SubscriptionModal } from '../components/SubscriptionModal';
import { useTheme } from '../../../shared/hooks/useTheme';
import { useMasterStore } from '../../../store/useMasterStore';
import { useUserStore } from '../../../store/useUserStore';
import { useGroupStore } from '../../../store/useGroupStore';
import { useBoostAvailability } from '../../../services/api/boost';
import { BoostButton } from '../../../shared/components/ui/BoostButton';
import { GlassButton } from '../../../shared/components/ui/Glass';
import { font, glass, radius } from '../../../shared/theme/theme';
import { asksOnLaunch, FCMService } from '../../../services/notifications/FCMService';
import { useHideTabBar, useTabBarSpace } from '../../../app/navigation/FloatingTabBar';
import { CARD_MARGIN, CARD_TOP } from '../deck/SwipeDeck';
import { LocationGate } from '../components/LocationGate';
import { PushPrompt } from '../components/PushPrompt';
import { DEFAULT_FILTERS, type DeckFilters } from '../filters';
import { loadFilters, saveFilters } from '../savedFilters';
import { useSubscriptionStatus } from '../../../services/api/monetization';
import { useLocationGate } from '../hooks/useLocationGate';
import HiddenFromSwipe from '../components/HiddenFromSwipe';

const TABS: { key: 'user' | 'group'; label: string }[] = [
  { key: 'user', label: 'People' },
  { key: 'group', label: 'Double dates' },
];
const HEADER_CONTROL = 42;
const TRACK_PADDING = 4;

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
  const { group, setGroup } = useGroupStore();
  const [activeTab, setActiveTab] = useState<'user' | 'group'>('user');
  const navigation = useNavigation<any>();

  const activeEntityId = activeTab === 'user'
    ? (userData.entityId || userData.id)
    : group?.id;

  const { data: boostData, refetch: refetchBoost } = useBoostAvailability(activeEntityId);
  const isBoostActive = boostData?.is_boosted ?? false;
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [isBoostOpen, setIsBoostOpen] = useState(false);
  const [isActivateBoostOpen, setIsActivateBoostOpen] = useState(false);
  const [isDetailMode, setIsDetailMode] = useState(false);
  useHideTabBar(isDetailMode);
  // Discovery shows people nearby: no cards until the location is known.
  const location = useLocationGate();
  const tabBarSpace = useTabBarSpace();
  // The filters the user set, kept on this device per account (savedFilters);
  // the decks wait for them so they don't load once with the defaults first.
  const [filters, setFilters] = useState<DeckFilters>(DEFAULT_FILTERS);
  const [filtersReady, setFiltersReady] = useState(false);
  const { data: subscription } = useSubscriptionStatus();
  const [isSubscriptionOpen, setIsSubscriptionOpen] = useState(false);
  const [initialPlan, setInitialPlan] = useState<'plus' | 'premium' | 'ultimate'>('premium');
  const [isCheckingBoost, setIsCheckingBoost] = useState(false);

  // The white pill under the active tab slides between the two.
  const indicatorAnim = useRef(new Animated.Value(0)).current;
  const [trackWidth, setTrackWidth] = useState(0);

  React.useEffect(() => {
    if (!isLoaded) {
      fetchMasterData();
    }
  }, [isLoaded]);

  // Handle initial notification permission request on first landing (post-registration)
  React.useEffect(() => {
    const checkAndRequestPermission = async () => {
      try {
        const status = await FCMService.permissionStatus();

        if (status === 'not_determined' && asksOnLaunch) {
          const granted = await FCMService.requestPermission();
          if (granted) {
            await FCMService.registerDevice();
          }
        } else if (status === 'granted') {
          // If already authorized, ensure device is registered for this user
          await FCMService.registerDevice();
        }
      } catch (err) {
        console.error('[HomeScreen] Permission request failed:', err);
      }
    };

    if (userData?.id) {
      checkAndRequestPermission();
    }
  }, [userData?.id]);


  useEffect(() => {
    if (!userData?.id) return;
    let live = true;
    setFiltersReady(false);
    // Explorer Mode is checked against the plan once it is known, below.
    loadFilters(userData.id, true).then((saved) => {
      if (!live) return;
      setFilters(saved);
      setFiltersReady(true);
    });
    return () => {
      live = false;
    };
  }, [userData?.id]);

  // Explorer Mode needs a plan with passport_mode: off once that plan ends.
  const canExplore = !!subscription?.features?.passport_mode;
  useEffect(() => {
    if (!subscription || canExplore || !filters.explorerMode || !userData?.id) return;
    const kept = { ...filters, explorerMode: false };
    setFilters(kept);
    void saveFilters(userData.id, kept);
  }, [subscription, canExplore, filters, userData?.id]);

  const applyFilters = (next: DeckFilters) => {
    setFilters(next);
    if (userData?.id) void saveFilters(userData.id, next);
  };


  // The pill follows the active tab. The header (with the tabs) is part of
  // each deck, so switching tabs mounts a new one: the pill is moved by the
  // JS driver, which every mounted copy follows (a native-driven move only
  // reaches the view it started on).
  React.useEffect(() => {
    Animated.spring(indicatorAnim, {
      toValue: activeTab === 'group' ? 1 : 0,
      useNativeDriver: false,
      tension: 80,
      friction: 12,
    }).start();
  }, [activeTab, indicatorAnim]);

  const [checkingGroup, setCheckingGroup] = useState(false);

  // Double dates need a group: switch once it is known, or go and make one
  // (the tab does not flip over and back).
  const handleTabPress = async (tab: 'user' | 'group') => {
    if (tab === activeTab || checkingGroup) return;
    setIsDetailMode(false); // Reset detail mode when switching tabs
    if (tab === 'user' || group) {
      setActiveTab(tab);
      return;
    }
    setCheckingGroup(true);
    try {
      const fetchedGroup = await userService.getMyGroup();
      if (fetchedGroup?.id) {
        setGroup(fetchedGroup);
        setActiveTab('group');
        return;
      }
    } catch (e: any) {
      console.error('[HomeScreen] Failed to fetch group:', e);
    } finally {
      setCheckingGroup(false);
    }
    navigation.navigate('GroupManagement');
  };

  const tabWidth = Math.max(0, (trackWidth - TRACK_PADDING * 2) / 2);
  const indicatorTranslateX = indicatorAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, tabWidth],
  });

  const handleBoostPress = async () => {
    if (isCheckingBoost) return;
    setIsCheckingBoost(true);
    try {
      const result = await refetchBoost();
      const data = result.data;
      if (data && (data.is_boosted || data.boost_amount > 0)) {
        setIsActivateBoostOpen(true);
      } else {
        setIsBoostOpen(true);
      }
    } catch (error) {
      console.error('[HomeScreen] Failed to check boost availability:', error);
      setIsBoostOpen(true);
    } finally {
      setIsCheckingBoost(false);
    }
  };

  // Over a photo the controls are frosted; with no card (loading, empty) they
  // sit on the page and follow the theme.
  const renderHeader = (onPhoto: boolean) => {
    const control = onPhoto ? undefined : { backgroundColor: colors.surface2, borderColor: colors.border };
    const content = onPhoto ? glass.content : colors.text;
    const inactive = onPhoto ? glass.contentSecondary : colors.textSecondary;
    const activeBg = onPhoto ? glass.content : colors.text;
    const activeText = onPhoto ? '#17181C' : colors.background;
    return (
      <View>
        <View style={styles.header}>
          <GlassButton
            size={HEADER_CONTROL}
            style={control}
            hitSlop={2}
            onPress={() => setIsFilterOpen(true)}
            accessibilityLabel="Filters"
          >
            <SlidersHorizontal size={19} color={content} strokeWidth={2.2} />
          </GlassButton>

          <View
            style={[styles.tabTrack, onPhoto ? styles.tabTrackGlass : control]}
            accessibilityRole="tablist"
            accessibilityLabel="Who to see"
            onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}
          >
            {tabWidth > 0 && (
              <Animated.View
                style={[
                  styles.tabIndicator,
                  { width: tabWidth, backgroundColor: activeBg, transform: [{ translateX: indicatorTranslateX }] },
                ]}
              />
            )}
            {TABS.map((tab) => {
              const isActive = activeTab === tab.key;
              return (
                <TouchableOpacity
                  key={tab.key}
                  style={styles.tabButton}
                  onPress={() => handleTabPress(tab.key)}
                  activeOpacity={0.8}
                  hitSlop={{ top: 4, bottom: 4 }}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: isActive }}
                  accessibilityLabel={tab.label}
                >
                  <Text
                    style={[styles.tabLabel, isActive ? styles.tabLabelActive : null, { color: isActive ? activeText : inactive }]}
                    numberOfLines={1}
                  >
                    {tab.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <BoostButton
            isActive={isBoostActive}
            isChecking={isCheckingBoost}
            size={HEADER_CONTROL}
            tone={onPhoto ? 'glass' : 'surface'}
            onPress={handleBoostPress}
          />
        </View>
        <PushPrompt onPhoto={onPhoto} />
      </View>
    );
  };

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

const styles = StyleSheet.create({
  gateCard: {
    flex: 1,
    marginTop: CARD_TOP,
    marginHorizontal: CARD_MARGIN,
    borderRadius: radius.card,
    borderWidth: 1,
    overflow: 'hidden',
  },
  gateHeader: {
    paddingTop: 12,
    paddingHorizontal: 12,
  },
  screen: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  tabTrack: {
    flex: 1,
    flexDirection: 'row',
    padding: TRACK_PADDING,
    borderRadius: 999,
    borderWidth: 1,
  },
  tabTrackGlass: {
    backgroundColor: glass.background,
    borderColor: glass.border,
  },
  tabIndicator: {
    position: 'absolute',
    top: TRACK_PADDING,
    bottom: TRACK_PADDING,
    left: TRACK_PADDING,
    borderRadius: 999,
  },
  tabButton: {
    flex: 1,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  tabLabel: {
    ...font('semibold', 14),
  },
  tabLabelActive: {
    ...font('extrabold', 14),
  },
});
