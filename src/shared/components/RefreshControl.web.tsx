import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, View, type RefreshControlProps } from 'react-native';
import { RotateCw } from 'lucide-react-native';

import { useTheme } from '../hooks/useTheme';

/** How far the finger travels for the indicator to move one pixel. */
const RESISTANCE = 0.5;
/** Pulled this far (px, after resistance), letting go refreshes. */
const THRESHOLD = 64;
/** The indicator stops following the finger here. */
const MAX_PULL = 96;
/** Where the indicator rests while the refresh runs. */
const REFRESHING_AT = 56;
const SIZE = 40;

/**
 * Pull to refresh for the web. react-native-web's ScrollView wraps itself in
 * its refreshControl (passing the scroll view as children), so this wraps the
 * list: pulled down from its top, an indicator follows the finger, and let go
 * past THRESHOLD it calls onRefresh and spins while `refreshing`.
 */
export function RefreshControl({ refreshing, onRefresh, tintColor, progressViewOffset = 0, style, children }: RefreshControlProps & { children?: React.ReactNode }) {
  const { colors } = useTheme();
  const wrapper = useRef<View>(null);
  const indicator = useRef<View>(null);
  const [pull, setPull] = useState(0);
  // Read in the touch handlers, which are attached once.
  const live = useRef({ refreshing, onRefresh, pull: 0 });
  live.current.refreshing = refreshing;
  live.current.onRefresh = onRefresh;

  useEffect(() => {
    const root = wrapper.current as unknown as HTMLElement | null;
    if (!root) return;
    const scroller = () =>
      Array.from(root.children).find((el) => el !== (indicator.current as unknown as Element)) as HTMLElement | undefined;
    let startY: number | null = null;

    const setLive = (value: number) => {
      live.current.pull = value;
      setPull(value);
    };
    const onStart = (e: TouchEvent) => {
      const list = scroller();
      startY = !live.current.refreshing && list && list.scrollTop <= 0 ? e.touches[0].clientY : null;
    };
    const onMove = (e: TouchEvent) => {
      if (startY === null) return;
      const dy = e.touches[0].clientY - startY;
      const list = scroller();
      if (dy <= 0 || (list && list.scrollTop > 0)) {
        startY = null;
        setLive(0);
        return;
      }
      // The list is at its top and pulled down: this is ours, not a scroll.
      if (e.cancelable) e.preventDefault();
      setLive(Math.min(MAX_PULL, dy * RESISTANCE));
    };
    const onEnd = () => {
      if (startY === null) return;
      startY = null;
      if (live.current.pull >= THRESHOLD) live.current.onRefresh?.();
      setLive(0);
    };

    root.addEventListener('touchstart', onStart, { passive: true });
    root.addEventListener('touchmove', onMove, { passive: false });
    root.addEventListener('touchend', onEnd);
    root.addEventListener('touchcancel', onEnd);
    return () => {
      root.removeEventListener('touchstart', onStart);
      root.removeEventListener('touchmove', onMove);
      root.removeEventListener('touchend', onEnd);
      root.removeEventListener('touchcancel', onEnd);
    };
  }, []);

  const offset = refreshing ? REFRESHING_AT : pull;
  const shown = refreshing || pull > 0;
  const color = tintColor ?? colors.primary;

  return (
    <View ref={wrapper} style={[styles.wrapper, style]}>
      {children}
      <View
        ref={indicator}
        pointerEvents="none"
        style={[
          styles.indicator,
          {
            top: progressViewOffset - SIZE,
            opacity: shown ? Math.min(1, offset / THRESHOLD) : 0,
            transform: [{ translateY: offset }],
            backgroundColor: colors.surface,
            borderColor: colors.border,
          },
        ]}
        accessibilityElementsHidden={!refreshing}
        accessibilityLabel={refreshing ? 'Refreshing' : undefined}
      >
        {refreshing ? (
          <ActivityIndicator size="small" color={color} />
        ) : (
          <View style={{ transform: [{ rotate: `${(pull / THRESHOLD) * 270}deg` }] }}>
            <RotateCw size={18} color={color} strokeWidth={2.6} />
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { flex: 1, overflow: 'hidden' },
  indicator: {
    position: 'absolute',
    alignSelf: 'center',
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
