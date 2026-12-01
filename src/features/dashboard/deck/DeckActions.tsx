/** The row of choices over the bottom of the top card: rewind, pass, crush, like, open. */
import React from 'react';
import { View, StyleSheet, TouchableOpacity, ActivityIndicator, useWindowDimensions } from 'react-native';
import { Heart, X, Star, RotateCcw, Lock, ChevronUp } from 'lucide-react-native';
import { Profile } from '../../../shared/types/profile';
import { useTheme } from '../../../shared/hooks/useTheme';
import { GlassButton } from '../../../shared/components/ui/Glass';
import { darkColors, glass } from '../../../shared/theme/theme';
import { CARD_MARGIN, SwipeDirection } from './SwipeDeck';

const ACTIONS_BOTTOM = 18;
const ACTIONS_INSET = CARD_MARGIN + 14;
const SMALL_BUTTON = 46;
const CRUSH_BUTTON = 50;
const PILL_HEIGHT = 58;
const PILL_MAX_WIDTH = 88;

interface DeckActionsProps {
  top: Profile;
  tabBarSpace: number;
  canRewind: boolean;
  lastWasPass: boolean;
  rewinding: boolean;
  onRewind: () => void;
  onSwipe: (direction: SwipeDirection) => void;
  onOpen: () => void;
}

export function DeckActions({ top, tabBarSpace, canRewind, lastWasPass, rewinding, onRewind, onSwipe, onOpen }: DeckActionsProps) {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  // The pills give way on narrow screens so the row always fits.
  const fixed = SMALL_BUTTON * 2 + CRUSH_BUTTON + 6 * 4;
  const pillWidth = Math.min(PILL_MAX_WIDTH, Math.floor((width - ACTIONS_INSET * 2 - fixed) / 2));

  return (
    <View style={[styles.actions, { bottom: tabBarSpace + ACTIONS_BOTTOM }]} pointerEvents="box-none">
      <GlassButton
        size={SMALL_BUTTON}
        style={canRewind && !lastWasPass && styles.buttonDisabled}
        onPress={onRewind}
        // Only the last swipe, and only a pass: a like has been sent.
        disabled={rewinding || (canRewind && !lastWasPass)}
        accessibilityLabel={canRewind ? 'Rewind last pass' : 'Rewind last pass (Premium)'}
        accessibilityState={{ disabled: rewinding || (canRewind && !lastWasPass), busy: rewinding }}
      >
        {rewinding ? (
          <ActivityIndicator size="small" color={glass.content} />
        ) : (
          <RotateCcw size={19} color={canRewind ? darkColors.amber : glass.contentSecondary} strokeWidth={2.6} />
        )}
        {!canRewind && (
          <View style={styles.lockBadge}>
            <Lock size={10} color={darkColors.background} strokeWidth={3} />
          </View>
        )}
      </GlassButton>

      <GlassButton
        size={PILL_HEIGHT}
        width={pillWidth}
        accessibilityLabel="Pass"
        onPress={() => onSwipe('left')}
      >
        <X size={28} color={glass.content} strokeWidth={2.8} />
      </GlassButton>

      <TouchableOpacity
        style={[styles.solid, styles.crushButton, { backgroundColor: colors.crush, shadowColor: colors.crush }]}
        accessibilityRole="button"
        accessibilityLabel="Crush"
        activeOpacity={0.8}
        onPress={() => onSwipe('top')}
      >
        <Star size={21} color={glass.content} fill={glass.content} />
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.solid, styles.likeButton, { width: pillWidth, backgroundColor: colors.primary, shadowColor: colors.primary }]}
        accessibilityRole="button"
        accessibilityLabel="Like"
        activeOpacity={0.8}
        onPress={() => onSwipe('right')}
      >
        <Heart size={28} color={glass.content} fill={glass.content} />
      </TouchableOpacity>

      <GlassButton
        size={SMALL_BUTTON}
        accessibilityLabel={top.type === 'group' ? `Open the group ${top.name}` : `Open ${top.name}'s profile`}
        onPress={onOpen}
      >
        <ChevronUp size={20} color={glass.content} strokeWidth={2.6} />
      </GlassButton>
    </View>
  );
}

const styles = StyleSheet.create({
  actions: {
    position: 'absolute',
    left: ACTIONS_INSET,
    right: ACTIONS_INSET,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  solid: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
    borderRadius: 999,
    shadowOpacity: 0.45,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  crushButton: {
    width: CRUSH_BUTTON,
    height: CRUSH_BUTTON,
  },
  likeButton: {
    height: PILL_HEIGHT,
  },
  buttonDisabled: {
    opacity: 0.4,
  },
  lockBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: darkColors.amber,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
