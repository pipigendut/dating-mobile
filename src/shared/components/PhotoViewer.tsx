import React, { useEffect, useState } from 'react';
import { BackHandler, Image, Modal, Platform, Pressable, StyleSheet, Text, View, useWindowDimensions, type ViewStyle } from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronLeft, ChevronRight, X } from 'lucide-react-native';

import { getImageSource } from '../utils/image';
import { font, glass, radius } from '../theme/theme';

const MAX_SCALE = 4;
const DOUBLE_TAP_SCALE = 2.5;
/** How far a photo at its normal size is dragged sideways to go to the next. */
const SWIPE_DISTANCE = 80;
/** How far it is dragged down to close the viewer. */
const CLOSE_DISTANCE = 120;

interface PhotoViewerProps {
  photos: string[];
  /** The photo shown first; null keeps the viewer closed. */
  index: number | null;
  onClose: () => void;
  /** Shown on top: who sent the photo, and when (a chat photo). */
  title?: string;
  subtitle?: string;
}

/**
 * Photos full screen, one at a time: pinch or double-tap to zoom, drag a
 * zoomed photo around, swipe (or the arrows) to the next one, swipe down (or
 * Esc on the web) to close.
 */
export function PhotoViewer({ photos, index, onClose, title, subtitle }: PhotoViewerProps) {
  const insets = useSafeAreaInsets();
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    if (index !== null) setCurrent(index);
  }, [index]);

  useEffect(() => {
    if (index === null) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => sub.remove();
  }, [index, onClose]);

  useEffect(() => {
    if (Platform.OS !== 'web' || index === null || typeof document === 'undefined') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [index, onClose]);

  // In a browser, a two-finger pinch also zooms the page (iOS Safari does it
  // even with maximum-scale=1), which takes the gesture from the photo. While
  // the viewer is open, Safari's pinch events are stopped; touch-action on
  // the photo hands the rest of its touches to the gesture handler.
  useEffect(() => {
    if (Platform.OS !== 'web' || index === null || typeof document === 'undefined') return;
    const stop = (e: Event) => e.preventDefault();
    const events = ['gesturestart', 'gesturechange', 'gestureend'];
    events.forEach((name) => document.addEventListener(name, stop, { passive: false }));
    return () => events.forEach((name) => document.removeEventListener(name, stop));
  }, [index]);

  const go = (step: number) => setCurrent((i) => Math.min(photos.length - 1, Math.max(0, i + step)));
  const many = photos.length > 1;

  return (
    <Modal visible={index !== null} animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      {/* A Modal is its own root: gestures need their handler root inside it. */}
      <GestureHandlerRootView style={styles.screen}>
        {index !== null && photos[current] && (
          // A new photo starts at its normal size.
          <ZoomableImage key={current} url={photos[current]} onSwipe={go} onClose={onClose} />
        )}

        <View style={[styles.top, { paddingTop: insets.top + 12 }]} pointerEvents="box-none">
          {title ? (
            <View style={styles.caption}>
              <Text style={styles.captionTitle} numberOfLines={1}>{title}</Text>
              {!!subtitle && <Text style={styles.captionSub} numberOfLines={1}>{subtitle}</Text>}
            </View>
          ) : many ? (
            <View style={styles.counter}>
              <Text style={styles.counterText}>
                {current + 1} / {photos.length}
              </Text>
            </View>
          ) : (
            <View />
          )}
          <Pressable onPress={onClose} style={styles.round} accessibilityRole="button" accessibilityLabel="Close photo">
            <X size={22} color={glass.content} strokeWidth={2.4} />
          </Pressable>
        </View>

        {many && current > 0 && (
          <Pressable
            onPress={() => go(-1)}
            style={[styles.round, styles.arrow, styles.arrowLeft]}
            accessibilityRole="button"
            accessibilityLabel="Previous photo"
          >
            <ChevronLeft size={24} color={glass.content} strokeWidth={2.4} />
          </Pressable>
        )}
        {many && current < photos.length - 1 && (
          <Pressable
            onPress={() => go(1)}
            style={[styles.round, styles.arrow, styles.arrowRight]}
            accessibilityRole="button"
            accessibilityLabel="Next photo"
          >
            <ChevronRight size={24} color={glass.content} strokeWidth={2.4} />
          </Pressable>
        )}
      </GestureHandlerRootView>
    </Modal>
  );
}

function ZoomableImage({ url, onSwipe, onClose }: { url: string; onSwipe: (step: number) => void; onClose: () => void }) {
  const { width, height } = useWindowDimensions();
  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const savedX = useSharedValue(0);
  const savedY = useSharedValue(0);

  // A zoomed photo may move until its edge reaches the screen's.
  const clamp = (value: number, size: number, s: number) => {
    'worklet';
    const limit = Math.max(0, (size * s - size) / 2);
    return Math.min(limit, Math.max(-limit, value));
  };

  const reset = () => {
    'worklet';
    scale.value = withTiming(1);
    savedScale.value = 1;
    x.value = withTiming(0);
    y.value = withTiming(0);
    savedX.value = 0;
    savedY.value = 0;
  };

  const pinch = Gesture.Pinch()
    .onUpdate((e) => {
      scale.value = Math.min(MAX_SCALE, Math.max(1, savedScale.value * e.scale));
    })
    .onEnd(() => {
      if (scale.value < 1.05) {
        reset();
        return;
      }
      savedScale.value = scale.value;
      x.value = withTiming(clamp(x.value, width, scale.value));
      y.value = withTiming(clamp(y.value, height, scale.value));
      savedX.value = x.value;
      savedY.value = y.value;
    });

  const pan = Gesture.Pan()
    .averageTouches(true)
    .onUpdate((e) => {
      if (savedScale.value > 1) {
        x.value = clamp(savedX.value + e.translationX, width, scale.value);
        y.value = clamp(savedY.value + e.translationY, height, scale.value);
      } else if (e.translationY > 0 && e.translationY > Math.abs(e.translationX)) {
        // Dragged down: it follows the finger, to close.
        y.value = e.translationY;
        x.value = 0;
      } else {
        // At normal size the photo follows the finger sideways, to swipe.
        x.value = e.translationX;
        y.value = 0;
      }
    })
    .onEnd((e) => {
      if (savedScale.value > 1) {
        savedX.value = x.value;
        savedY.value = y.value;
        return;
      }
      if (y.value > CLOSE_DISTANCE) {
        runOnJS(onClose)();
        return;
      }
      if (Math.abs(e.translationX) > SWIPE_DISTANCE) runOnJS(onSwipe)(e.translationX < 0 ? 1 : -1);
      x.value = withTiming(0);
      y.value = withTiming(0);
    });

  const doubleTap = Gesture.Tap()
    .numberOfTaps(2)
    .onEnd((e) => {
      if (savedScale.value > 1) {
        reset();
        return;
      }
      // Zooms in on the point tapped.
      const toX = clamp((width / 2 - e.x) * (DOUBLE_TAP_SCALE - 1), width, DOUBLE_TAP_SCALE);
      const toY = clamp((height / 2 - e.y) * (DOUBLE_TAP_SCALE - 1), height, DOUBLE_TAP_SCALE);
      scale.value = withTiming(DOUBLE_TAP_SCALE);
      savedScale.value = DOUBLE_TAP_SCALE;
      x.value = withTiming(toX);
      y.value = withTiming(toY);
      savedX.value = toX;
      savedY.value = toY;
    });

  const style = useAnimatedStyle(() => {
    const transform: ViewStyle['transform'] = [{ translateX: x.value }, { translateY: y.value }, { scale: scale.value }];
    return { transform };
  });

  return (
    <GestureDetector gesture={Gesture.Exclusive(doubleTap, Gesture.Simultaneous(pinch, pan))}>
      <Animated.View style={[StyleSheet.absoluteFill, webTouch, style]} accessibilityLabel="Photo. Double-tap to zoom.">
        <Image source={getImageSource(url)} style={{ width, height }} resizeMode="contain" />
      </Animated.View>
    </GestureDetector>
  );
}

/** Every touch on the photo goes to the gesture handler, none to the page. */
const webTouch = (Platform.OS === 'web' ? { touchAction: 'none' } : {}) as ViewStyle;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#000',
  },
  top: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    paddingHorizontal: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  caption: {
    flexShrink: 1,
    marginRight: 12,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: radius.pill,
    backgroundColor: glass.background,
  },
  captionTitle: {
    ...font('bold', 14),
    color: glass.content,
  },
  captionSub: {
    ...font('medium', 12),
    color: glass.contentSecondary,
  },
  counter: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: glass.background,
  },
  counterText: {
    ...font('bold', 13),
    color: glass.content,
  },
  round: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: glass.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  arrow: {
    position: 'absolute',
    top: '50%',
    marginTop: -22,
  },
  arrowLeft: {
    left: 12,
  },
  arrowRight: {
    right: 12,
  },
});
