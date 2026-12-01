/** Discover's controls over the deck: filters, the People / Double dates tabs, boost, and the push prompt. */
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated } from 'react-native';
import { SlidersHorizontal } from 'lucide-react-native';
import { useTheme } from '../../../../shared/hooks/useTheme';
import { BoostButton } from '../../../../shared/components/ui/BoostButton';
import { GlassButton } from '../../../../shared/components/ui/Glass';
import { font, glass } from '../../../../shared/theme/theme';
import { PushPrompt } from '../PushPrompt';
import type { DiscoverTab } from '../../hooks/useDiscoverTabs';

const TABS: { key: DiscoverTab; label: string }[] = [
  { key: 'user', label: 'People' },
  { key: 'group', label: 'Double dates' },
];
const HEADER_CONTROL = 42;
const TRACK_PADDING = 4;

interface DiscoverHeaderProps {
  onPhoto: boolean;
  activeTab: DiscoverTab;
  indicatorAnim: Animated.Value;
  trackWidth: number;
  setTrackWidth: (width: number) => void;
  onTabPress: (tab: DiscoverTab) => void;
  onOpenFilters: () => void;
  isBoostActive: boolean;
  isCheckingBoost: boolean;
  onBoostPress: () => void;
}

// Over a photo the controls are frosted; with no card (loading, empty) they
// sit on the page and follow the theme.
export function DiscoverHeader({
  onPhoto,
  activeTab,
  indicatorAnim,
  trackWidth,
  setTrackWidth,
  onTabPress,
  onOpenFilters,
  isBoostActive,
  isCheckingBoost,
  onBoostPress,
}: DiscoverHeaderProps) {
  const { colors } = useTheme();

  const tabWidth = Math.max(0, (trackWidth - TRACK_PADDING * 2) / 2);
  const indicatorTranslateX = indicatorAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, tabWidth],
  });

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
          onPress={onOpenFilters}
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
                onPress={() => onTabPress(tab.key)}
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
          onPress={onBoostPress}
        />
      </View>
      <PushPrompt onPhoto={onPhoto} />
    </View>
  );
}

const styles = StyleSheet.create({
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
