import React, { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EyeOff } from 'lucide-react-native';

import { useTabBarSpace } from '../../../app/navigation/FloatingTabBar';
import { useShowInSwipe } from '../../../shared/hooks/useShowInSwipe';
import { useTheme } from '../../../shared/hooks/useTheme';
import { font } from '../../../shared/theme/theme';
import { usePendingLinkStore } from '../../../store/usePendingLinkStore';

// Events is home for someone hidden from Swipe: the app opens there once per
// launch, unless a link already says where to go.
let openedEvents = false;

/**
 * Swipe and Likes while the user is hidden from Swipe (here for events only):
 * a card to turn Swipe on, or go to Events.
 */
export default function HiddenFromSwipe({ title, opensEvents = false }: { title: string; opensEvents?: boolean }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const tabBarSpace = useTabBarSpace();
  const navigation = useNavigation<any>();
  const { set, busy } = useShowInSwipe();

  useEffect(() => {
    if (!opensEvents || openedEvents) return;
    openedEvents = true;
    if (!usePendingLinkStore.getState().link) navigation.navigate('Events');
  }, [opensEvents, navigation]);

  return (
    <View style={[styles.screen, { backgroundColor: colors.background, paddingTop: insets.top, paddingBottom: tabBarSpace }]}>
      <Text style={[styles.title, { color: colors.text }]} accessibilityRole="header">
        {title}
      </Text>
      <View style={styles.middle}>
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={[styles.icon, { backgroundColor: colors.surface2 }]}>
            <EyeOff size={28} color={colors.text} strokeWidth={2} />
          </View>
          <Text style={[styles.heading, { color: colors.text }]}>You&apos;re hidden from Swipe</Text>
          <Text style={[styles.body, { color: colors.textSecondary }]}>
            Turn it on to see people nearby. They&apos;ll see you too.
          </Text>
          <TouchableOpacity
            style={[styles.primary, { backgroundColor: colors.primary }]}
            onPress={() => set(true)}
            disabled={busy}
            accessibilityRole="button"
            accessibilityState={{ busy }}
          >
            {busy ? <ActivityIndicator color={colors.white} /> : <Text style={[styles.primaryText, { color: colors.white }]}>Show me in Swipe</Text>}
          </TouchableOpacity>
          <TouchableOpacity style={styles.secondary} onPress={() => navigation.navigate('Events')} accessibilityRole="button">
            <Text style={[styles.secondaryText, { color: colors.text }]}>Go to Events</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: 16 },
  title: { ...font('extrabold', 28, 34), letterSpacing: -0.5, paddingTop: 18, paddingBottom: 6 },
  middle: { flex: 1, justifyContent: 'center' },
  card: { borderRadius: 22, borderWidth: 1, paddingTop: 28, paddingHorizontal: 20, paddingBottom: 18, alignItems: 'center', gap: 12 },
  icon: { width: 64, height: 64, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  heading: { ...font('extrabold', 22, 28), textAlign: 'center' },
  body: { ...font('medium', 15, 22), textAlign: 'center' },
  primary: { alignSelf: 'stretch', height: 50, borderRadius: 999, alignItems: 'center', justifyContent: 'center', marginTop: 6 },
  primaryText: { ...font('extrabold', 15) },
  secondary: { alignSelf: 'stretch', height: 46, alignItems: 'center', justifyContent: 'center' },
  secondaryText: { ...font('extrabold', 15) },
});
