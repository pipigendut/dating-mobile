import React, { useEffect } from 'react';
import { StyleProp, StyleSheet, Text, TouchableOpacity, View, ViewStyle } from 'react-native';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Heart, Layers, MessageCircle, User as UserIcon } from 'lucide-react-native';
import { useTheme } from '../../shared/hooks/useTheme';
import { font } from '../../shared/theme/theme';
import { useChatStore } from '../../store/useChatStore';

const BAR_HEIGHT = 68;
const BAR_GAP = 12;

/**
 * How much room the floating bar takes at the bottom of a tab screen. Tab
 * screens draw under it, so their scrolling content ends this far up.
 */
export function useTabBarSpace(): number {
  const insets = useSafeAreaInsets();
  return BAR_HEIGHT + Math.max(insets.bottom, BAR_GAP) + BAR_GAP;
}

/**
 * Hides the bar while a tab screen shows something full screen of its own,
 * such as an open profile with its choices at the bottom.
 */
export function useHideTabBar(hidden: boolean) {
  const navigation = useNavigation();
  useEffect(() => {
    navigation.setOptions({ tabBarStyle: hidden ? { display: 'none' } : undefined });
  }, [navigation, hidden]);
}

const LABELS: Record<string, string> = { Swipe: 'Discover', Likes: 'Likes', Chats: 'Chats', Profile: 'Profile' };

/** The main navigation: icons on a bar that floats above the screen. */
export function FloatingTabBar({ state, navigation, descriptors }: BottomTabBarProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const likes = useChatStore((s) => s.likesSummary?.count ?? 0);
  const unread = useChatStore((s) => s.conversations.some((c) => c.unread_count > 0));

  const current = descriptors[state.routes[state.index].key];
  if (StyleSheet.flatten(current.options.tabBarStyle as StyleProp<ViewStyle>)?.display === 'none') return null;

  return (
    <View
      style={[
        styles.bar,
        { backgroundColor: colors.tabBar, borderColor: colors.border, bottom: Math.max(insets.bottom, BAR_GAP) },
      ]}
    >
      {state.routes.map((route, index) => {
        const focused = state.index === index;
        const color = focused ? colors.primary : colors.textSecondary;
        const label = LABELS[route.name] ?? route.name;
        const onPress = () => {
          const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (!focused && !event.defaultPrevented) navigation.navigate(route.name, route.params);
        };

        let icon: React.ReactNode = null;
        let badge: React.ReactNode = null;
        if (route.name === 'Swipe') icon = <Layers color={color} size={24} />;
        if (route.name === 'Likes') {
          icon = <Heart color={color} size={24} fill={focused ? color : 'none'} />;
          if (likes > 0 && !focused) {
            badge = (
              <View style={[styles.count, { backgroundColor: colors.primary }]}>
                <Text style={styles.countText}>{likes > 99 ? '99+' : likes}</Text>
              </View>
            );
          }
        }
        if (route.name === 'Chats') {
          icon = <MessageCircle color={color} size={24} fill={focused ? color : 'none'} />;
          if (unread && !focused) badge = <View style={[styles.dot, { backgroundColor: colors.primary, borderColor: colors.tabBar }]} />;
        }
        if (route.name === 'Profile') icon = <UserIcon color={color} size={24} fill={focused ? color : 'none'} />;

        return (
          <TouchableOpacity
            key={route.key}
            onPress={onPress}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            accessibilityLabel={label}
            style={[styles.item, focused && { backgroundColor: colors.primarySoft }]}
          >
            {icon}
            {badge}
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
    justifyContent: 'space-around',
    paddingHorizontal: 8,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 12,
  },
  item: {
    width: 60,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  count: {
    position: 'absolute',
    top: 4,
    right: 6,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 5,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countText: {
    ...font('extrabold', 11),
    color: '#FFFFFF',
  },
  dot: {
    position: 'absolute',
    top: 10,
    right: 16,
    width: 10,
    height: 10,
    borderRadius: 999,
    borderWidth: 2,
  },
});
