import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Check, ChevronDown, Search, X } from 'lucide-react-native';

import { font } from '../../../shared/theme/theme';
import { showAlert } from '../../../shared/alert/showAlert';
import { JoinRequestFilter, useJoinRequests } from '../../../services/api/event';
import { useMasterStore } from '../../../store/useMasterStore';
import { useEventContext } from '../EventThemeContext';
import PersonAvatar from './PersonAvatar';

/** Age ranges organizers filter requests by. */
const AGES: { label: string; min?: number; max?: number }[] = [
  { label: 'Any age' },
  { label: '18–24', min: 18, max: 24 },
  { label: '25–30', min: 25, max: 30 },
  { label: '31–40', min: 31, max: 40 },
  { label: '41+', min: 41 },
];

/**
 * Pending requests to join, for organizers: search by name or @username,
 * filter by age and gender, approve or reject one, or select several for the
 * bar at the bottom of the Requests page.
 */
export default function JoinRequestsCard({
  selected,
  onSelect,
  onDecide,
  deciding,
  full,
}: {
  selected: Set<string>;
  onSelect: (ids: string[], on: boolean) => void;
  onDecide: (ids: string[], approve: boolean) => void;
  deciding: boolean;
  /** No room left: approving waits for a higher quota. */
  full: boolean;
}) {
  const { event, theme } = useEventContext();
  const { genders, isLoaded, fetchMasterData } = useMasterStore();
  useEffect(() => {
    if (!isLoaded) fetchMasterData();
  }, [isLoaded, fetchMasterData]);

  const [search, setSearch] = useState('');
  const [age, setAge] = useState(AGES[0]);
  const [gender, setGender] = useState<{ id: string; name: string }>();
  // The search is sent once typing pauses.
  const [q, setQ] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => setQ(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const filter: JoinRequestFilter = { q: q || undefined, min_age: age.min, max_age: age.max, gender: gender?.id };
  const { data, isLoading } = useJoinRequests(event.id, filter, true);
  const rows = data?.items ?? [];
  const filtered = !!(q || age.min || age.max || gender);
  if (!filtered && !isLoading && !rows.length) {
    return (
      <View style={[styles.card, styles.emptyCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Text style={[styles.note, { color: theme.textSecondary }]}>No requests waiting. New ones show up here.</Text>
      </View>
    );
  }

  const allShown = rows.length > 0 && rows.every((r) => selected.has(r.id));
  const pickAge = () =>
    showAlert('Age', undefined, [
      ...AGES.map((a) => ({ text: a.label, onPress: () => setAge(a) })),
      { text: 'Cancel', style: 'cancel' as const },
    ]);
  const pickGender = () =>
    showAlert('Gender', undefined, [
      { text: 'All genders', onPress: () => setGender(undefined) },
      ...genders.map((g) => ({ text: g.name, onPress: () => setGender({ id: g.id, name: g.name }) })),
      { text: 'Cancel', style: 'cancel' as const },
    ]);
  const chip = (label: string, on: boolean, onPress: () => void) => (
    <TouchableOpacity
      onPress={onPress}
      style={[styles.chip, on ? { backgroundColor: theme.primary, borderColor: theme.primary } : { borderColor: theme.border, backgroundColor: theme.background }]}
      accessibilityRole="button"
    >
      <Text style={[styles.chipText, { color: on ? theme.onPrimary : theme.text }]}>{label}</Text>
      <ChevronDown size={13} color={on ? theme.onPrimary : theme.text} strokeWidth={2.6} />
    </TouchableOpacity>
  );
  const box = (on: boolean, label: string, onPress: () => void) => (
    <TouchableOpacity
      onPress={onPress}
      hitSlop={8}
      style={[styles.box, on ? { backgroundColor: theme.primary, borderColor: theme.primary } : { borderColor: theme.borderStrong }]}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: on }}
      accessibilityLabel={label}
    >
      {on && <Check size={13} color={theme.onPrimary} strokeWidth={3.4} />}
    </TouchableOpacity>
  );

  return (
    <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <View style={styles.head}>
        <Text style={[styles.label, { color: theme.textSecondary }]} accessibilityRole="header">
          Requests ({data?.total ?? 0})
        </Text>
        <Text style={[styles.note, { color: theme.textSecondary }]}>
          {full ? `Full · ${event.participant_count} / ${event.quota}` : `${event.quota - event.participant_count} places left`}
        </Text>
      </View>
      <View style={[styles.search, { backgroundColor: theme.background, borderColor: theme.border }]}>
        <Search size={16} color={theme.textSecondary} strokeWidth={2.4} />
        <TextInput
          style={[styles.searchInput, { color: theme.text }]}
          value={search}
          onChangeText={setSearch}
          placeholder="Search name or @username"
          placeholderTextColor={theme.textSecondary}
          autoCapitalize="none"
          autoCorrect={false}
          accessibilityLabel="Search requests"
        />
        {!!search && (
          <TouchableOpacity onPress={() => setSearch('')} hitSlop={8} accessibilityRole="button" accessibilityLabel="Clear search">
            <X size={16} color={theme.textSecondary} strokeWidth={2.4} />
          </TouchableOpacity>
        )}
      </View>
      <View style={styles.chips}>
        {chip(age.min || age.max ? `Age ${age.label}` : 'Any age', !!(age.min || age.max), pickAge)}
        {chip(gender ? gender.name : 'All genders', !!gender, pickGender)}
      </View>

      {isLoading ? (
        <ActivityIndicator color={theme.text} style={styles.loading} />
      ) : !rows.length ? (
        <Text style={[styles.note, styles.empty, { color: theme.textSecondary }]}>No requests match.</Text>
      ) : (
        <>
          <View style={styles.selectAll}>
            {box(allShown, `Select all ${rows.length} shown`, () => onSelect(rows.map((r) => r.id), !allShown))}
            <Text style={[styles.note, styles.bold, { color: theme.textSecondary }]}>Select all {rows.length} shown</Text>
          </View>
          {rows.map((r, index) => (
            <View key={r.id} style={[styles.row, index > 0 && { borderTopWidth: 1, borderTopColor: theme.border }]}>
              {box(selected.has(r.id), `Select ${r.name}`, () => onSelect([r.id], !selected.has(r.id)))}
              <PersonAvatar name={r.name} uri={r.photo_url} size={40} />
              <View style={styles.who}>
                <Text style={[styles.name, { color: theme.text }]} numberOfLines={1}>
                  {r.age > 0 ? `${r.name}, ${r.age}` : r.name}
                </Text>
                <Text style={[styles.meta, { color: theme.textSecondary }]} numberOfLines={1}>
                  @{r.username}
                  {r.gender ? ` · ${r.gender.name}` : ''}
                  {r.via === 'link' ? ' · via link' : r.via === 'code' ? ' · via code' : ''}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => onDecide([r.id], false)}
                disabled={deciding}
                style={[styles.act, { borderColor: theme.border, backgroundColor: theme.background }]}
                accessibilityRole="button"
                accessibilityLabel={`Reject ${r.name}`}
              >
                <X size={16} color={theme.text} strokeWidth={2.6} />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => onDecide([r.id], true)}
                disabled={deciding || full}
                style={[styles.act, { backgroundColor: theme.primary, borderColor: theme.primary }, (deciding || full) && styles.dimmed]}
                accessibilityRole="button"
                accessibilityLabel={full ? `Approve ${r.name} (the event is full)` : `Approve ${r.name}`}
              >
                <Check size={16} color={theme.onPrimary} strokeWidth={2.8} />
              </TouchableOpacity>
            </View>
          ))}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 22, borderWidth: 1, paddingTop: 16, paddingLeft: 16, paddingRight: 14, paddingBottom: 8, gap: 10 },
  head: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  label: { ...font('bold', 12), letterSpacing: 1, textTransform: 'uppercase' },
  note: { ...font('medium', 13, 18) },
  bold: { ...font('bold', 13, 18) },
  search: { height: 44, borderRadius: 999, borderWidth: 1, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 8 },
  searchInput: { ...font('semibold', 14), flex: 1, minWidth: 0, height: '100%', padding: 0 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { height: 34, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 6 },
  chipText: { ...font('bold', 13) },
  loading: { paddingVertical: 16 },
  empty: { paddingVertical: 12, textAlign: 'center' },
  emptyCard: { paddingBottom: 16 },
  selectAll: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 60 },
  box: { width: 22, height: 22, borderRadius: 7, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  who: { flex: 1, minWidth: 0, gap: 1 },
  name: { ...font('extrabold', 15) },
  meta: { ...font('semibold', 12) },
  act: { width: 38, height: 38, borderRadius: 999, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  dimmed: { opacity: 0.4 },
});
