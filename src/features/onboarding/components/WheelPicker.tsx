import React, { useEffect, useRef } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View, type NativeScrollEvent, type NativeSyntheticEvent, type ViewStyle } from 'react-native';

import { useTheme } from '../../../shared/hooks/useTheme';
import { font, radius } from '../../../shared/theme/theme';

export const WHEEL_ITEM_HEIGHT = 45;
const VISIBLE_ITEMS = 3;

// The browser snaps the wheel itself; snapToInterval is native only.
const webSnap = (Platform.OS === 'web' ? { scrollSnapType: 'y mandatory' } : {}) as ViewStyle;
const webSnapItem = (Platform.OS === 'web' ? { scrollSnapAlign: 'center' } : {}) as ViewStyle;

interface WheelPickerProps {
  data: string[];
  value: string;
  onChange: (value: string) => void;
  /** What the wheel picks, for screen readers ("Day"). */
  label: string;
}

/**
 * A scrolling wheel of values; the one in the middle is picked. The value
 * follows the scroll as it moves, so it works the same on the phones and the
 * web (where scrolling has no momentum events), and tapping a value picks it.
 */
export function WheelPicker({ data, value, onChange, label }: WheelPickerProps) {
  const { colors } = useTheme();
  const scroller = useRef<ScrollView>(null);
  const index = Math.max(0, data.indexOf(value));
  // The index the wheel shows, so a scroll reports each change once.
  const shown = useRef(index);

  const scrollTo = (i: number, animated: boolean) => scroller.current?.scrollTo({ y: i * WHEEL_ITEM_HEIGHT, animated });

  // A value changed from outside (a day past the month's end) moves the wheel.
  useEffect(() => {
    if (index !== shown.current) {
      shown.current = index;
      scrollTo(index, true);
    }
  }, [index]);

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const i = Math.min(data.length - 1, Math.max(0, Math.round(e.nativeEvent.contentOffset.y / WHEEL_ITEM_HEIGHT)));
    if (i !== shown.current) {
      shown.current = i;
      onChange(data[i]);
    }
  };

  return (
    <View style={styles.wheel} accessibilityLabel={`${label}, ${value}`}>
      <View pointerEvents="none" style={[styles.highlight, { backgroundColor: colors.surface2 }]} />
      <ScrollView
        ref={scroller}
        style={webSnap}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        snapToInterval={WHEEL_ITEM_HEIGHT}
        decelerationRate="fast"
        scrollEventThrottle={16}
        onScroll={onScroll}
        // Starts on the value, once the wheel has its size.
        onLayout={() => scrollTo(index, false)}
      >
        {data.map((item, i) => {
          const selected = item === value;
          return (
            <Pressable
              key={item}
              onPress={() => scrollTo(i, true)}
              style={[styles.item, webSnapItem]}
              accessibilityRole="button"
              accessibilityLabel={`${label} ${item}`}
              accessibilityState={{ selected }}
            >
              <Text style={[selected ? font('extrabold', 20) : font('medium', 16), { color: selected ? colors.text : colors.textSecondary }]}>
                {item}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wheel: {
    height: WHEEL_ITEM_HEIGHT * VISIBLE_ITEMS,
    width: '100%',
    overflow: 'hidden',
  },
  highlight: {
    position: 'absolute',
    top: WHEEL_ITEM_HEIGHT,
    left: 6,
    right: 6,
    height: WHEEL_ITEM_HEIGHT,
    borderRadius: radius.control,
  },
  // One empty row above and below, so the first and last values reach the middle.
  content: {
    paddingVertical: WHEEL_ITEM_HEIGHT,
  },
  item: {
    height: WHEEL_ITEM_HEIGHT,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
