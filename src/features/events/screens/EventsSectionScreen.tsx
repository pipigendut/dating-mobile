import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronLeft, ChevronRight, Search, SlidersHorizontal, X } from 'lucide-react-native';

import { RefreshControl } from '../../../shared/components/RefreshControl';
import { ScreenLayout } from '../../../shared/components/layout/ScreenLayout';
import { useTheme } from '../../../shared/hooks/useTheme';
import {
  EventListFilter,
  EventSection,
  useEventList,
  useEventsOverview,
} from '../../../services/api/event';
import EventFilterSheet, { WHEN } from '../components/EventFilterSheet';
import EventListCard from '../components/EventListCard';
import { SECTION_TITLE } from './EventsScreen';
import { styles } from './EventsSectionScreen.styles';

const EMPTY: Record<EventSection, string> = {
  mine: 'Nothing coming up. Accept an invitation, or ask to join a public event.',
  invitations: 'No invitations right now.',
  public: 'No public events right now. Check back soon.',
  past: 'Events you took part in or organized show here once they end.',
};

/**
 * See all: one section of Events, filtered on the server and loaded a page
 * at a time as you scroll. Your events end with a way to Past events.
 */
export default function EventsSectionScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const section: EventSection = route.params?.section ?? 'public';
  const [search, setSearch] = useState('');
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<Omit<EventListFilter, 'q'>>({});
  const [sheet, setSheet] = useState(false);
  // The search is sent once typing pauses.
  useEffect(() => {
    const timer = setTimeout(() => setQ(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);
  const query = useMemo(() => ({ ...filter, q: q || undefined }), [filter, q]);
  const list = useEventList(section, query);
  const { data: overview } = useEventsOverview(section === 'mine');

  const active = [filter.when, filter.city, filter.places_left, filter.role].filter(Boolean).length;
  const narrowed = active > 0 || !!q;
  const whenLabel = WHEN.find((w) => w.value === (filter.when ?? ''))?.label ?? 'Any time';

  const chip = (label: string, on: boolean, onPress: () => void, icon?: React.ReactNode) => (
    <TouchableOpacity
      onPress={onPress}
      style={[styles.chip, on ? { backgroundColor: colors.text, borderColor: colors.text } : { backgroundColor: colors.surface, borderColor: colors.border }]}
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
    >
      {icon}
      <Text style={[styles.chipText, { color: on ? colors.background : colors.text }]}>{label}</Text>
    </TouchableOpacity>
  );

  const header = (
    <View style={styles.tools}>
      <View style={[styles.search, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Search size={16} color={colors.textSecondary} strokeWidth={2.4} />
        <TextInput
          style={[styles.searchInput, { color: colors.text }]}
          value={search}
          onChangeText={setSearch}
          placeholder="Search events"
          placeholderTextColor={colors.textSecondary}
          autoCorrect={false}
          returnKeyType="search"
          accessibilityLabel="Search events"
        />
        {!!search && (
          <TouchableOpacity onPress={() => setSearch('')} hitSlop={8} accessibilityRole="button" accessibilityLabel="Clear search">
            <X size={16} color={colors.textSecondary} strokeWidth={2.4} />
          </TouchableOpacity>
        )}
      </View>
      {section !== 'past' && (
        <View style={styles.chips}>
          {chip(whenLabel, !!filter.when, () => setSheet(true), undefined)}
          {chip(active ? `Filters · ${active}` : 'Filters', false, () => setSheet(true), (
            <SlidersHorizontal size={14} color={colors.text} strokeWidth={2.4} />
          ))}
          {section === 'public' &&
            chip('Places left', !!filter.places_left, () => setFilter((f) => ({ ...f, places_left: !f.places_left || undefined })))}
        </View>
      )}
      {!list.isLoading && (
        <Text style={[styles.total, { color: colors.textSecondary }]}>
          {list.total} {list.total === 1 ? 'event' : 'events'}
        </Text>
      )}
    </View>
  );

  const footer = (
    <View>
      {list.isFetchingNextPage && (
        <View style={styles.more}>
          <ActivityIndicator color={colors.textSecondary} />
          <Text style={[styles.moreText, { color: colors.textSecondary }]}>Loading more…</Text>
        </View>
      )}
      {section === 'mine' && !list.hasNextPage && !!overview?.past_total && (
        <TouchableOpacity
          style={[styles.past, { backgroundColor: colors.surface, borderColor: colors.border }]}
          onPress={() => navigation.push('EventsSection', { section: 'past' })}
          accessibilityRole="button"
        >
          <Text style={[styles.pastText, { color: colors.text }]}>Past events ({overview.past_total})</Text>
          <ChevronRight size={18} color={colors.textSecondary} strokeWidth={2.4} />
        </TouchableOpacity>
      )}
    </View>
  );

  return (
    <ScreenLayout>
      <View style={styles.head}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={[styles.back, { backgroundColor: colors.surface, borderColor: colors.border }]}
          accessibilityRole="button"
          accessibilityLabel="Back"
        >
          <ChevronLeft size={22} color={colors.text} strokeWidth={2.6} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: colors.text }]} accessibilityRole="header">
          {SECTION_TITLE[section]}
        </Text>
      </View>
      <FlatList
        data={list.items}
        keyExtractor={(item) => item.event.id}
        renderItem={({ item }) => <EventListCard item={item} section={section} />}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 40 }]}
        ListHeaderComponent={header}
        ListFooterComponent={footer}
        keyboardShouldPersistTaps="handled"
        onEndReached={() => list.hasNextPage && !list.isFetchingNextPage && list.fetchNextPage()}
        onEndReachedThreshold={0.6}
        refreshControl={<RefreshControl refreshing={list.isRefetching && !list.isFetchingNextPage} onRefresh={list.refetch} tintColor={colors.textSecondary} />}
        ListEmptyComponent={
          list.isLoading ? (
            <ActivityIndicator style={styles.loading} color={colors.primary} />
          ) : (
            <View style={styles.empty}>
              <Text style={[styles.emptyTitle, { color: colors.text }]}>
                {narrowed ? 'No events match' : section === 'past' ? 'No past events yet' : 'Nothing here'}
              </Text>
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                {narrowed ? 'Try another day, or fewer filters.' : EMPTY[section]}
              </Text>
              {narrowed && (
                <TouchableOpacity
                  onPress={() => {
                    setSearch('');
                    setFilter({});
                  }}
                  style={[styles.clear, { backgroundColor: colors.surface2 }]}
                  accessibilityRole="button"
                >
                  <Text style={[styles.clearText, { color: colors.text }]}>Clear search and filters</Text>
                </TouchableOpacity>
              )}
            </View>
          )
        }
      />
      <EventFilterSheet
        visible={sheet}
        section={section}
        value={filter}
        onClose={() => setSheet(false)}
        onApply={(next) => {
          setFilter(next);
          setSheet(false);
        }}
      />
    </ScreenLayout>
  );
}
