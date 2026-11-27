import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef } from 'react';
import { StyleSheet, Text, useWindowDimensions, View, ViewStyle } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Extrapolation,
  interpolate,
  runOnJS,
  SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { Identified, VISIBLE_CARDS } from './queue';
import { radius } from '../../../shared/theme/theme';

export type SwipeDirection = 'left' | 'right' | 'top';

export interface SwipeDeckHandle {
  /** Throws the top card out, as a swipe would (the action buttons). */
  swipe: (direction: SwipeDirection) => void;
}

interface Props<T extends Identified> {
  cards: T[];
  renderCard: (card: T) => React.ReactNode;
  /** Called once the card has left the screen. */
  onSwiped: (card: T, direction: SwipeDirection) => void;
  /** No swiping (e.g. while the profile is open). */
  disabled?: boolean;
}

// Fraction of the screen a drag must pass to count as a swipe, and the speed
// (points per second) that counts as a fling even when shorter.
const SWIPE_X = 0.28;
const SWIPE_Y = 0.2;
const FLING_SPEED = 900;
const OUT_DURATION = 220;
// How the cards behind are drawn: each a bit smaller, shrunk from its bottom
// edge and set lower, so the next one peeks out under the top card.
const STACK_SCALE = 0.05;
const STACK_OFFSET = 8;
/** The card's shape: inset from the screen edges, with rounded corners. */
export const CARD_MARGIN = 8;
export const CARD_RADIUS = radius.card;
/** How far below the deck's top the cards start. */
export const CARD_TOP = 4;
/** Where the controls drawn over the top of a card end; the card's own content starts below. */
export const CARD_HEADER_SPACE = 66;
/** The choices sit over the bottom of a card; its text ends above them. */
export const CARD_ACTIONS_SPACE = 96;

/**
 * A stack of cards: the top one follows the finger; the ones behind grow into
 * place as it leaves, so there is always a card under the one being swiped.
 * Cards are keyed by id, so a card keeps its state (photos loaded, the photo
 * shown) as it moves up the stack.
 */
function SwipeDeckInner<T extends Identified>(
  { cards, renderCard, onSwiped, disabled }: Props<T>,
  ref: React.Ref<SwipeDeckHandle>
) {
  // How far the top card is from leaving (0 resting, 1 at the threshold);
  // the cards behind follow it.
  const progress = useSharedValue(0);
  const flingTop = useRef<((d: SwipeDirection) => void) | null>(null);
  const visible = cards.slice(0, VISIBLE_CARDS);
  const topId = visible[0]?.id;

  // A new top card: the cards behind have moved up a place, so the stack is at
  // rest again. Before paint, so they do not jump for a frame.
  useLayoutEffect(() => {
    progress.value = 0;
  }, [topId, progress]);

  useImperativeHandle(ref, () => ({ swipe: (d) => flingTop.current?.(d) }), []);

  return (
    <View style={styles.deck} pointerEvents="box-none">
      {/* Drawn back to front: the top card is the last child, so it is on top. */}
      {visible
        .map((card, index) => (
          <DeckCard
            key={card.id}
            card={card}
            index={index}
            progress={progress}
            disabled={disabled || index > 0}
            onSwiped={onSwiped}
            registerFling={index === 0 ? flingTop : undefined}
          >
            {renderCard(card)}
          </DeckCard>
        ))
        .reverse()}
    </View>
  );
}

export const SwipeDeck = forwardRef(SwipeDeckInner) as <T extends Identified>(
  props: Props<T> & { ref?: React.Ref<SwipeDeckHandle> }
) => React.ReactElement;

interface CardProps<T extends Identified> {
  card: T;
  index: number;
  progress: SharedValue<number>;
  disabled?: boolean;
  onSwiped: (card: T, direction: SwipeDirection) => void;
  registerFling?: React.MutableRefObject<((d: SwipeDirection) => void) | null>;
  children: React.ReactNode;
}

function DeckCard<T extends Identified>({
  card,
  index,
  progress,
  disabled,
  onSwiped,
  registerFling,
  children,
}: CardProps<T>) {
  const { width, height } = useWindowDimensions();
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  // Set once the card is on its way out, so it is not swiped twice.
  const leaving = useSharedValue(false);
  const isTop = index === 0;

  const done = useCallback((direction: SwipeDirection) => onSwiped(card, direction), [card, onSwiped]);

  const fling = useCallback(
    (direction: SwipeDirection) => {
      'worklet';
      if (leaving.value) return;
      leaving.value = true;
      const toX = direction === 'left' ? -width * 1.5 : direction === 'right' ? width * 1.5 : x.value;
      const toY = direction === 'top' ? -height * 1.2 : y.value;
      progress.value = withTiming(1, { duration: OUT_DURATION });
      y.value = withTiming(toY, { duration: OUT_DURATION });
      x.value = withTiming(toX, { duration: OUT_DURATION }, (finished) => {
        if (finished) runOnJS(done)(direction);
      });
    },
    [done, height, leaving, progress, width, x, y]
  );

  // The action buttons throw the top card.
  useEffect(() => {
    if (!registerFling) return;
    registerFling.current = (d) => fling(d);
    return () => {
      if (registerFling.current) registerFling.current = null;
    };
  }, [registerFling, fling]);

  const pan = Gesture.Pan()
    .enabled(isTop && !disabled)
    // Leave small movements to taps (photo navigation, open profile).
    .minDistance(8)
    .onUpdate((e) => {
      if (leaving.value) return;
      x.value = e.translationX;
      y.value = e.translationY;
      progress.value = Math.min(
        1,
        Math.max(Math.abs(e.translationX) / (width * SWIPE_X), -Math.min(e.translationY, 0) / (height * SWIPE_Y))
      );
    })
    .onEnd((e) => {
      if (leaving.value) return;
      const horizontal = Math.abs(e.translationX) >= Math.abs(e.translationY);
      if (horizontal && (Math.abs(e.translationX) > width * SWIPE_X || Math.abs(e.velocityX) > FLING_SPEED)) {
        fling(e.translationX > 0 ? 'right' : 'left');
      } else if (!horizontal && (e.translationY < -height * SWIPE_Y || e.velocityY < -FLING_SPEED)) {
        fling('top');
      } else {
        x.value = withSpring(0, { damping: 18, stiffness: 180 });
        y.value = withSpring(0, { damping: 18, stiffness: 180 });
        progress.value = withSpring(0, { damping: 18, stiffness: 180 });
      }
    });

  const style = useAnimatedStyle(() => {
    // The top card follows the finger; a card behind moves one place up the
    // stack as the top card leaves.
    const step = isTop ? 0 : index - progress.value;
    const rotate = isTop ? interpolate(x.value, [-width, 0, width], [-12, 0, 12], Extrapolation.CLAMP) : 0;
    const transform: ViewStyle['transform'] = [
      { translateX: isTop ? x.value : 0 },
      { translateY: isTop ? y.value : STACK_OFFSET * step },
      { rotate: `${rotate}deg` },
      { scale: 1 - STACK_SCALE * step },
    ];
    return { transform, transformOrigin: 'center bottom' };
  });

  const like = useAnimatedStyle(() => ({
    opacity: isTop ? interpolate(x.value, [0, width * SWIPE_X], [0, 1], Extrapolation.CLAMP) : 0,
  }));
  const pass = useAnimatedStyle(() => ({
    opacity: isTop ? interpolate(x.value, [-width * SWIPE_X, 0], [1, 0], Extrapolation.CLAMP) : 0,
  }));
  const crush = useAnimatedStyle(() => ({
    opacity: isTop
      ? interpolate(y.value, [-height * SWIPE_Y, 0], [1, 0], Extrapolation.CLAMP) *
        interpolate(Math.abs(x.value), [0, width * 0.15], [1, 0], Extrapolation.CLAMP)
      : 0,
  }));

  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[styles.card, style]} pointerEvents={isTop ? 'auto' : 'none'}>
        {/* The shadow sits outside, the rounded clip inside: iOS clips shadows with overflow. */}
        <View style={styles.clip}>{children}</View>
        <Animated.View style={[styles.stamp, styles.likeStamp, like]} pointerEvents="none">
          <Text style={[styles.stampText, { color: '#22c55e' }]}>LIKE</Text>
        </Animated.View>
        <Animated.View style={[styles.stamp, styles.passStamp, pass]} pointerEvents="none">
          <Text style={[styles.stampText, { color: '#ef4444' }]}>PASS</Text>
        </Animated.View>
        <Animated.View style={[styles.stamp, styles.crushStamp, crush]} pointerEvents="none">
          <Text style={[styles.stampText, { color: '#3b82f6' }]}>CRUSH</Text>
        </Animated.View>
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  deck: {
    flex: 1,
  },
  card: {
    position: 'absolute',
    top: CARD_TOP,
    left: CARD_MARGIN,
    right: CARD_MARGIN,
    borderRadius: CARD_RADIUS,
    backgroundColor: '#111827',
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  clip: {
    borderRadius: CARD_RADIUS,
    overflow: 'hidden',
  },
  stamp: {
    position: 'absolute',
    borderWidth: 4,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  likeStamp: {
    top: 48,
    left: 24,
    transform: [{ rotate: '-14deg' }],
    borderColor: '#22c55e',
  },
  passStamp: {
    top: 48,
    right: 24,
    transform: [{ rotate: '14deg' }],
    borderColor: '#ef4444',
  },
  crushStamp: {
    top: '35%',
    alignSelf: 'center',
    borderColor: '#3b82f6',
  },
  stampText: {
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: 2,
  },
});
