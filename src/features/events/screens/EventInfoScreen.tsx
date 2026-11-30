import React from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Calendar, ChevronLeft, MapPin, Users } from 'lucide-react-native';

import { GlassButton } from '../../../shared/components/ui/Glass';
import { font, glass } from '../../../shared/theme/theme';
import EventRanking from '../components/EventRanking';
import EventStatusBar from '../components/EventStatusBar';
import { useEventTabBarSpace } from '../components/EventTabBar';
import StatusPill from '../components/StatusPill';
import { useEventContext } from '../EventThemeContext';
import { formatEventRange, STATUS_LABEL } from '../format';
import { useBackToEvents } from '../useBackToEvents';

const SHADE_TOP = ['rgba(0,0,0,0.45)', 'rgba(0,0,0,0)'] as const;
const SHADE_BOTTOM = ['rgba(0,0,0,0)', 'rgba(0,0,0,0.4)', 'rgba(0,0,0,0.88)'] as const;

/** What the event is: description, when, where, who runs it, how full it is. */
export default function EventInfoScreen() {
  const { event, theme } = useEventContext();
  const insets = useSafeAreaInsets();
  const bottom = useEventTabBarSpace();
  const back = useBackToEvents();

  const row = (icon: React.ReactNode, text: string) => (
    <View style={styles.row}>
      {icon}
      <Text style={[styles.rowText, { color: theme.text }]}>{text}</Text>
    </View>
  );
  const card = (label: string, children: React.ReactNode) => (
    <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <Text style={[styles.label, { color: theme.textSecondary }]} accessibilityRole="header">
        {label}
      </Text>
      {children}
    </View>
  );
  const iconProps = { size: 17, color: theme.textSecondary, strokeWidth: 2.2 };

  return (
    <ScrollView style={{ backgroundColor: theme.background }} contentContainerStyle={{ paddingBottom: bottom + 12 }}>
      {/* With a cover the tab shows no event bar: the cover carries the title. */}
      {event.cover_url ? (
        <View style={[styles.hero, { height: 210 + insets.top }]}>
          <EventStatusBar light />
          <Image source={{ uri: event.cover_url }} style={StyleSheet.absoluteFill} accessibilityLabel="Event cover" />
          <LinearGradient colors={SHADE_TOP} style={[styles.shadeTop, { height: insets.top + 60 }]} pointerEvents="none" />
          <LinearGradient colors={SHADE_BOTTOM} locations={[0, 0.32, 1]} style={styles.shadeBottom} pointerEvents="none" />
          <Text style={styles.heroTitle} numberOfLines={2} accessibilityRole="header">
            {event.title}
          </Text>
          <GlassButton size={44} style={[styles.heroBack, { top: insets.top + 14 }]} onPress={back} accessibilityLabel="Back to events">
            <ChevronLeft size={22} color={glass.content} strokeWidth={2.6} />
          </GlassButton>
        </View>
      ) : null}

      <View style={[styles.cards, !event.cover_url && styles.cardsTop]}>
        <View style={[styles.card, styles.statusCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <StatusPill
            label={STATUS_LABEL[event.status]}
            color={theme.onPrimary}
            live={event.status === 'ongoing'}
            style={{ backgroundColor: theme.primary }}
          />
          {row(<Calendar {...iconProps} />, formatEventRange(event.starts_at, event.ends_at))}
          {!!event.location && row(<MapPin {...iconProps} />, event.location)}
          {event.my_role === 'organizer' && row(<Users {...iconProps} />, `${event.participant_count} of ${event.quota} places taken`)}
        </View>

        <EventRanking />

        {!!event.description && card('About', <Text style={[styles.body, { color: theme.text }]}>{event.description}</Text>)}
        {card(
          'Organized by',
          <Text style={[styles.strong, { color: theme.text }]}>{event.organizers.map((o) => o.name).join(', ') || '—'}</Text>
        )}
        {card(
          'How it works',
          <Text style={[styles.muted, { color: theme.textSecondary }]}>
            While the event is on, like the people you would like to meet, comment on their profiles and message anyone
            taking part. Likes stay private: when two of you like each other it is a match, revealed when the event
            ends, along with the ranking of likes. Then chats with your matches stay open; the rest becomes read-only.
          </Text>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  hero: { borderBottomLeftRadius: 28, borderBottomRightRadius: 28, overflow: 'hidden', justifyContent: 'flex-end' },
  shadeTop: { position: 'absolute', left: 0, right: 0, top: 0 },
  shadeBottom: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '70%' },
  heroBack: { position: 'absolute', left: 14 },
  heroTitle: { ...font('extrabold', 28, 34), letterSpacing: -0.5, color: glass.content, marginHorizontal: 18, marginBottom: 16 },
  cards: { paddingHorizontal: 10, paddingTop: 10, gap: 10 },
  cardsTop: { paddingTop: 12 },
  card: { borderRadius: 22, borderWidth: 1, padding: 16, gap: 8 },
  statusCard: { gap: 10 },
  label: { ...font('bold', 12), letterSpacing: 1, textTransform: 'uppercase' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  rowText: { ...font('semibold', 15, 20), flex: 1 },
  body: { ...font('medium', 15, 22) },
  strong: { ...font('bold', 15, 22) },
  muted: { ...font('medium', 14, 20) },
});
