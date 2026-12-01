/** Filters sheet for an Events section: When, City, Places left and Your role. */
import React, { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '../../../shared/components/ui/Button';
import { useTheme } from '../../../shared/hooks/useTheme';
import { font } from '../../../shared/theme/theme';
import { EventListFilter, EventSection, EventWhen, useEventCities } from '../../../services/api/event';

export const WHEN: { value: EventWhen; label: string }[] = [
  { value: '', label: 'Any time' },
  { value: 'now', label: 'Happening now' },
  { value: 'today', label: 'Today' },
  { value: 'week', label: 'This week' },
  { value: 'month', label: 'This month' },
];

/** When, City, Places left (public) and Taking part / Organizer (yours). */
export default function EventFilterSheet({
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
  chip: { height: 36, paddingHorizontal: 13, borderRadius: 999, borderWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 6 },
  chipText: { ...font('bold', 13) },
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
