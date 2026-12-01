import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Modal, Pressable, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronLeft, ChevronRight, Search, SlidersHorizontal, X } from 'lucide-react-native';

import { RefreshControl } from '../../../shared/components/RefreshControl';
import { ScreenLayout } from '../../../shared/components/layout/ScreenLayout';
import { Button } from '../../../shared/components/ui/Button';
import { useTheme } from '../../../shared/hooks/useTheme';
import { font } from '../../../shared/theme/theme';
import {
  EventListFilter,
  EventSection,
  EventWhen,
  useEventCities,
  useEventList,
  useEventsOverview,
} from '../../../services/api/event';
import EventListCard from '../components/EventListCard';
import { SECTION_TITLE } from './EventsScreen';

const WHEN: { value: EventWhen; label: string }[] = [
  { value: '', label: 'Any time' },
  { value: 'now', label: 'Happening now' },
  { value: 'today', label: 'Today' },
  { value: 'week', label: 'This week' },
  { value: 'month', label: 'This month' },
];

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
      <FilterSheet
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

/** When, City, Places left (public) and Taking part / Organizer (yours). */
function FilterSheet({
  visible,
  section,
  value,
  onClose,
  onApply,
}: {
  visible: boolean;
  section: EventSection;
  value: Omit<EventListFilter, 'q'>;
  onClose: () => void;
  onApply: (f: Omit<EventListFilter, 'q'>) => void;
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { data: cities = [] } = useEventCities();
  const [draft, setDraft] = useState(value);
  useEffect(() => {
    if (visible) setDraft(value);
  }, [visible, value]);

  const pick = (label: string, on: boolean, onPress: () => void) => (
    <TouchableOpacity
      key={label}
      onPress={onPress}
      style={[styles.chip, on ? { backgroundColor: colors.text, borderColor: colors.text } : { backgroundColor: colors.surface, borderColor: colors.border }]}
      accessibilityRole="radio"
      accessibilityState={{ checked: on }}
    >
      <Text style={[styles.chipText, { color: on ? colors.background : colors.text }]}>{label}</Text>
    </TouchableOpacity>
  );
  const group = (title: string, children: React.ReactNode) => (
    <View style={styles.group}>
      <Text style={[styles.groupTitle, { color: colors.textSecondary }]}>{title}</Text>
      <View style={styles.wrap}>{children}</View>
    </View>
  );

  return (
    <Modal visible={visible} transparent animationType="slide" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }]} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" />
        <View
          style={[styles.sheet, { backgroundColor: colors.surface, borderColor: colors.border, paddingBottom: Math.max(insets.bottom, 20) + 14 }]}
          accessibilityViewIsModal
        >
          <View style={[styles.grabber, { backgroundColor: colors.border }]} />
          <Text style={[styles.sheetTitle, { color: colors.text }]} accessibilityRole="header">
            Filters
          </Text>
          {group('When', WHEN.map((w) => pick(w.label, (draft.when ?? '') === w.value, () => setDraft((d) => ({ ...d, when: w.value || undefined })))))}
          {cities.length > 0 &&
            group('City', [
              pick('Any', !draft.city, () => setDraft((d) => ({ ...d, city: undefined }))),
              ...cities.map((c) => pick(c, draft.city === c, () => setDraft((d) => ({ ...d, city: c })))),
            ])}
          {section === 'public' &&
            group('Places', [pick('Has places left', !!draft.places_left, () => setDraft((d) => ({ ...d, places_left: !d.places_left || undefined })))])}
          {section === 'mine' &&
            group('Your role', [
              pick('All', !draft.role, () => setDraft((d) => ({ ...d, role: undefined }))),
              pick('Taking part', draft.role === 'participant', () => setDraft((d) => ({ ...d, role: 'participant' }))),
              pick('Organizer', draft.role === 'organizer', () => setDraft((d) => ({ ...d, role: 'organizer' }))),
            ])}
          <View style={styles.sheetActions}>
            <Button title="Reset" variant="secondary" onPress={() => setDraft({})} style={styles.flex} />
            <Button title="Show events" onPress={() => onApply(draft)} style={styles.flex} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 14, paddingBottom: 8, paddingHorizontal: 16 },
  back: { width: 42, height: 42, borderRadius: 999, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  title: { ...font('extrabold', 26, 32), letterSpacing: -0.5, flex: 1 },
  content: { paddingHorizontal: 10, gap: 10, flexGrow: 1 },
  tools: { gap: 10 },
  search: { height: 46, borderRadius: 999, borderWidth: 1, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 8 },
  searchInput: { ...font('semibold', 14), flex: 1, minWidth: 0, height: '100%', padding: 0 },
  chips: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  chip: { height: 36, paddingHorizontal: 13, borderRadius: 999, borderWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 6 },
  chipText: { ...font('bold', 13) },
  total: { ...font('bold', 13), marginHorizontal: 6 },
  more: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, height: 56 },
  moreText: { ...font('bold', 13) },
  past: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 52, paddingHorizontal: 16, borderRadius: 18, borderWidth: 1, marginTop: 6 },
  pastText: { ...font('bold', 15) },
  loading: { marginTop: 40 },
  empty: { alignItems: 'center', gap: 8, paddingHorizontal: 24, paddingTop: 40 },
  emptyTitle: { ...font('extrabold', 20, 26), textAlign: 'center' },
  emptyText: { ...font('medium', 15, 22), textAlign: 'center' },
  clear: { marginTop: 8, minHeight: 44, paddingHorizontal: 20, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  clearText: { ...font('extrabold', 15) },
  overlay: { flex: 1, justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: 28, borderTopRightRadius: 28, borderWidth: 1, paddingHorizontal: 20, paddingTop: 10, gap: 14 },
  grabber: { width: 40, height: 5, borderRadius: 999, alignSelf: 'center' },
  sheetTitle: { ...font('extrabold', 22, 28) },
  group: { gap: 8 },
  groupTitle: { ...font('bold', 12), letterSpacing: 1, textTransform: 'uppercase' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  sheetActions: { flexDirection: 'row', gap: 8, marginTop: 4 },
  flex: { flex: 1 },
});
