import React, { useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { RefreshControl } from '../../../shared/components/RefreshControl';
import { useNavigation } from '@react-navigation/native';
import { CalendarHeart, ChevronRight, KeyRound } from 'lucide-react-native';

import { ScreenLayout } from '../../../shared/components/layout/ScreenLayout';
import { useTheme } from '../../../shared/hooks/useTheme';
import { font } from '../../../shared/theme/theme';
import { EventListItem, EventSection, useEventsOverview } from '../../../services/api/event';
import EventListCard from '../components/EventListCard';
import JoinCodeSheet from '../components/JoinCodeSheet';

export const SECTION_TITLE: Record<EventSection, string> = {
  mine: 'Your events',
  invitations: 'Invitations',
  public: 'Public events',
  past: 'Past events',
};

/**
 * Events: Join with a code, then the first 3 of Your events, Invitations and
 * Public events, each with See all. Every event is in one section only.
 */
export default function EventsScreen() {
  const navigation = useNavigation<any>();
  const { colors } = useTheme();
  const { data, isLoading, isError, refetch, isRefetching } = useEventsOverview();
  const [codeOpen, setCodeOpen] = useState(false);

  const section = (key: EventSection, page: { items: EventListItem[]; total: number } | undefined) =>
    !!page?.items.length && (
      <View style={styles.section} key={key}>
        <View style={styles.sectionHead}>
          <Text style={[styles.label, { color: colors.textSecondary }]} accessibilityRole="header">
            {SECTION_TITLE[key]}
          </Text>
          {(page.total > page.items.length || (key === 'mine' && !!data?.past_total)) && (
            <TouchableOpacity
              onPress={() => navigation.navigate('EventsSection', { section: key })}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel={`See all ${page.total} ${SECTION_TITLE[key]}`}
            >
              <Text style={[styles.seeAll, { color: colors.text }]}>See all ({page.total}) ›</Text>
            </TouchableOpacity>
          )}
        </View>
        {page.items.map((item) => (
          <EventListCard key={item.event.id} item={item} section={key} />
        ))}
      </View>
    );

  const empty = data && !data.mine.total && !data.invitations.total && !data.public.total;

  return (
    <ScreenLayout>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]} accessibilityRole="header">
          Events
        </Text>
      </View>
      {isLoading ? (
        <ActivityIndicator style={styles.center} color={colors.primary} />
      ) : isError ? (
        <View style={styles.center}>
          <Text style={[styles.emptyText, { color: colors.textSecondary }]}>Could not load your events.</Text>
          <TouchableOpacity
            onPress={() => refetch()}
            style={[styles.retry, { backgroundColor: colors.surface2, borderColor: colors.border }]}
            accessibilityRole="button"
          >
            <Text style={[styles.retryText, { color: colors.text }]}>Try again</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={colors.textSecondary} />}
        >
          <TouchableOpacity
            style={[styles.join, { backgroundColor: colors.surface, borderColor: colors.border }]}
            onPress={() => setCodeOpen(true)}
            accessibilityRole="button"
            accessibilityLabel="Join with a code"
            accessibilityHint="Enter an invite code from an organizer"
          >
            <View style={[styles.joinIcon, { backgroundColor: colors.primarySoft }]}>
              <KeyRound size={20} color={colors.primaryText} strokeWidth={2.4} />
            </View>
            <View style={styles.joinText}>
              <Text style={[styles.joinTitle, { color: colors.text }]}>Join with a code</Text>
              <Text style={[styles.joinNote, { color: colors.textSecondary }]}>Got an invite code from an organizer?</Text>
            </View>
            <ChevronRight size={18} color={colors.textSecondary} strokeWidth={2.4} />
          </TouchableOpacity>

          {empty ? (
            <View style={styles.center}>
              <View style={[styles.emptyIcon, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <CalendarHeart size={28} color={colors.text} />
              </View>
              <Text style={[styles.emptyTitle, { color: colors.text }]}>No events yet</Text>
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                Public events show up here when there are some. Invited by an organizer? Their invitation shows here too, or use their
                code above.
              </Text>
              {!!data?.past_total && (
                <TouchableOpacity
                  onPress={() => navigation.navigate('EventsSection', { section: 'past' })}
                  style={[styles.retry, { backgroundColor: colors.surface2, borderColor: colors.border }]}
                  accessibilityRole="button"
                >
                  <Text style={[styles.retryText, { color: colors.text }]}>Past events ({data.past_total})</Text>
                </TouchableOpacity>
              )}
            </View>
          ) : (
            <>
              {section('mine', data?.mine)}
              {section('invitations', data?.invitations)}
              {section('public', data?.public)}
            </>
          )}
        </ScrollView>
      )}
      <JoinCodeSheet visible={codeOpen} onClose={() => setCodeOpen(false)} />
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 14, paddingBottom: 6, paddingHorizontal: 16 },
  title: { ...font('extrabold', 28, 34), letterSpacing: -0.5 },
  content: { paddingHorizontal: 10, paddingTop: 10, paddingBottom: 120, gap: 10 },
  join: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, paddingHorizontal: 16, borderRadius: 22, borderWidth: 1 },
  joinIcon: { width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  joinText: { flex: 1, gap: 2 },
  joinTitle: { ...font('extrabold', 16) },
  joinNote: { ...font('medium', 13) },
  section: { gap: 10 },
  sectionHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 8, marginHorizontal: 6 },
  label: { ...font('bold', 12), letterSpacing: 1, textTransform: 'uppercase' },
  seeAll: { ...font('extrabold', 13) },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, minHeight: 300 },
  emptyIcon: { width: 64, height: 64, borderRadius: 999, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { ...font('extrabold', 20, 26), marginTop: 14 },
  emptyText: { ...font('medium', 15, 22), textAlign: 'center', marginTop: 6 },
  retry: { marginTop: 14, minHeight: 44, paddingHorizontal: 20, borderRadius: 999, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  retryText: { ...font('extrabold', 15) },
});
