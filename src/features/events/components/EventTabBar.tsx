import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Heart, Info, MessageCircle, Settings2, Users } from 'lucide-react-native';

import { font } from '../../../shared/theme/theme';
import { useEventContext } from '../EventThemeContext';

const BAR_HEIGHT = 68;
const BAR_GAP = 12;

/** How much room the floating event bar takes; tab screens end their content this far up. */
export function useEventTabBarSpace(): number {
  const insets = useSafeAreaInsets();
  return BAR_HEIGHT + Math.max(insets.bottom, 16) + BAR_GAP;
}

function icon(name: string, color: string, focused: boolean) {
  switch (name) {
    case 'EventParticipants':
      return <Users color={color} size={22} strokeWidth={2.2} />;
    case 'EventMatches':
      return <Heart color={color} size={22} strokeWidth={2.2} fill={focused ? color : 'none'} />;
    case 'EventChats':
      return <MessageCircle color={color} size={22} strokeWidth={2.2} fill={focused ? color : 'none'} />;
    case 'EventManage':
      return <Settings2 color={color} size={22} strokeWidth={2.2} />;
    default:
      return <Info color={color} size={22} strokeWidth={2.2} />;
  }
}

/** Event mode's navigation: a bar floating above the screen, in the event's colors. */
export function EventTabBar({ state, navigation, descriptors }: BottomTabBarProps) {
  const { theme } = useEventContext();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.bar,
        {
          backgroundColor: theme.surface,
          borderColor: theme.border,
          bottom: Math.max(insets.bottom, 16),
          justifyContent: state.routes.length > 3 ? 'space-around' : 'space-evenly',
        },
      ]}
    >
      {state.routes.map((route, index) => {
        const focused = state.index === index;
        const color = focused ? theme.primaryText : theme.textSecondary;
        const label = descriptors[route.key].options.title ?? route.name;
        const onPress = () => {
          const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (!focused && !event.defaultPrevented) navigation.navigate(route.name, route.params);
        };
        return (
          <TouchableOpacity
            key={route.key}
            onPress={onPress}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            accessibilityLabel={label}
            style={[styles.item, focused && { backgroundColor: theme.primarySoft }]}
          >
            {icon(route.name, color, focused)}
            <Text style={[styles.label, { color }]} numberOfLines={1}>
              {label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: BAR_GAP,
    right: BAR_GAP,
    height: BAR_HEIGHT,
    borderRadius: 26,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 30,
    shadowOffset: { width: 0, height: 10 },
    elevation: 12,
  },
  item: {
    width: 72,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  label: { ...font('bold', 11) },
});
