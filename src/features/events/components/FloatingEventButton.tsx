import React, { useEffect, useState } from 'react';
import { AppState, Image, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { CalendarHeart } from 'lucide-react-native';

import { useEventsOverview } from '../../../services/api/event';
import { eventNotices } from '../../../services/notifications/eventNotices';
import { useEventModeStore } from '../../../store/useEventModeStore';
import { useUserStore } from '../../../store/useUserStore';
import { darkColors, font } from '../../../shared/theme/theme';

const SIZE = 56;
const MARGIN = 10;
/** Screens of the Events area outside event mode; there too the button leads back. */
const EVENT_ROUTES = new Set(['Events', 'EventsSection', 'EventCode', 'EventInviteLink']);

/**
 * A floating button, like iOS's AssistiveTouch: it can be dragged and rests
 * on the left or right edge (remembered). In the app it opens Events (with a
 * badge for pending invitations); inside Events it becomes the Swipee icon
 * and leads back. Every signed-in user has it: event mode lists public events.
 */
export default function FloatingEventButton() {
  const navigation = useNavigation<any>();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { isLoggedIn, userStatus } = useUserStore();
  const active = isLoggedIn && userStatus === 'active';
  const { data, refetch } = useEventsOverview(active);

  // A push about events while the app is open: refresh.
  useEffect(() => eventNotices.on(() => refetch()), [refetch]);

  // Invitations may have arrived while the app was in the background.
  useEffect(() => {
    if (!active) return;
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') refetch();
    });
    return () => sub.remove();
  }, [active, refetch]);
  const { position, setPosition, initialize, exit, activeEventId } = useEventModeStore();
  const [route, setRoute] = useState<string | undefined>();

  useEffect(() => {
    initialize();
  }, [initialize]);

  // Follow the current route (this sits outside the navigators).
  useEffect(() => {
    const update = () => setRoute(navigation.getCurrentRoute?.()?.name);
    update();
    return navigation.addListener?.('state', update);
  }, [navigation]);

  // Event mode (and every screen inside it) sets activeEventId.
  const inEvents = !!activeEventId || (!!route && EVENT_ROUTES.has(route));
  const invitations = data?.invitations.total ?? 0;

  const minY = insets.top + MARGIN;
  const maxY = height - insets.bottom - SIZE - 80; // above the tab bar
  const xFor = (side: 'left' | 'right') => (side === 'left' ? MARGIN : width - SIZE - MARGIN);
  const yFor = (fraction: number) => minY + (maxY - minY) * fraction;

  const x = useSharedValue(xFor(position.side));
  const y = useSharedValue(yFor(position.y));
  const startX = useSharedValue(0);
  const startY = useSharedValue(0);

  // Follow a restored position or a rotation.
  useEffect(() => {
    x.value = xFor(position.side);
    y.value = yFor(position.y);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [position.side, position.y, width, height]);

  const save = (side: 'left' | 'right', fraction: number) => setPosition({ side, y: fraction });

  const open = () => {
    if (inEvents) {
      exit();
      navigation.navigate('Main');
    } else {
      navigation.navigate('Events');
    }
  };

  const pan = Gesture.Pan()
    .minDistance(4)
    .onStart(() => {
      startX.value = x.value;
      startY.value = y.value;
    })
    .onUpdate((e) => {
      x.value = startX.value + e.translationX;
      y.value = Math.min(Math.max(startY.value + e.translationY, minY), maxY);
    })
    .onEnd(() => {
      const side = x.value + SIZE / 2 < width / 2 ? 'left' : 'right';
      x.value = withSpring(side === 'left' ? MARGIN : width - SIZE - MARGIN, { damping: 18 });
      const fraction = maxY > minY ? (y.value - minY) / (maxY - minY) : 0;
      runOnJS(save)(side, fraction);
    });
  const tap = Gesture.Tap().onEnd(() => runOnJS(open)());
  const gesture = Gesture.Exclusive(pan, tap);

  const style = useAnimatedStyle(() => ({ left: x.value, top: y.value }));

  // Event mode is for everyone (public events to request), so the button
  // always shows for a signed-in user.
  if (!active) return null;

  return (
    <GestureDetector gesture={gesture}>
      <Animated.View
        style={[styles.button, style]}
        accessibilityRole="button"
        accessibilityLabel={
          inEvents
            ? 'Back to Swipee'
            : invitations > 0
              ? `Open events, ${invitations} ${invitations === 1 ? 'invitation' : 'invitations'}`
              : 'Open events'
        }
      >
        {inEvents ? (
          <Image source={require('../../../../assets/icon.png')} style={styles.icon} />
        ) : (
          <>
            <CalendarHeart size={24} color={darkColors.text} strokeWidth={2.1} />
            {invitations > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{invitations > 9 ? '9+' : invitations}</Text>
              </View>
            )}
          </>
        )}
      </Animated.View>
    </GestureDetector>
  );
}

// Dark in both app themes, like the frosted controls: it floats over photos and any screen.
const styles = StyleSheet.create({
  button: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    zIndex: 1000,
    elevation: 12,
    shadowColor: '#000',
    shadowOpacity: 0.5,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    backgroundColor: darkColors.surface,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: { width: SIZE - 8, height: SIZE - 8, borderRadius: (SIZE - 8) / 2 },
  badge: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: 22,
    height: 22,
    borderRadius: 999,
    paddingHorizontal: 5,
    borderWidth: 2,
    borderColor: darkColors.background,
    backgroundColor: darkColors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { ...font('extrabold', 11), color: darkColors.text },
});
