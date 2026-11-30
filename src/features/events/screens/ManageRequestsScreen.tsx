import React, { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { font } from '../../../shared/theme/theme';
import { showAlert } from '../../../shared/alert/showAlert';
import { eventInsideApi, useEventMutation } from '../../../services/api/event';
import JoinRequestsCard from '../components/JoinRequestsCard';
import { fail, kit, ManagePage, toast } from '../components/ManageKit';
import { useEventContext } from '../EventThemeContext';

/**
 * Requests to join, for organizers: approve or reject one, or tick several
 * for the bar at the bottom.
 */
export default function ManageRequestsScreen() {
  const { event, theme } = useEventContext();
  const insets = useSafeAreaInsets();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const decide = useEventMutation(event.id, (v: { ids: string[]; approve: boolean }) =>
    eventInsideApi.decideRequests(event.id, v.ids, v.approve)
  );
  const full = event.participant_count >= event.quota;

  const select = (ids: string[], on: boolean) =>
    setSelected((prev) => {
      const next = new Set(prev);
      ids.forEach((id) => (on ? next.add(id) : next.delete(id)));
      return next;
    });
  const onDecide = (ids: string[], approve: boolean) =>
    decide.mutate(
      { ids, approve },
      {
        onSuccess: (out) => {
          select(ids, false);
          if (!approve) return toast(`Rejected ${out.rejected}`);
          if (out.full > 0) {
            showAlert(`Approved ${out.approved}`, `${out.full} still waiting: the event is full. Raise the quota to approve them.`);
          } else {
            toast(`Approved ${out.approved}`);
          }
        },
        onError: fail(approve ? 'Could not approve' : 'Could not reject'),
      }
    );
  const confirmBulk = (approve: boolean) =>
    approve
      ? onDecide([...selected], true)
      : showAlert(`Reject ${selected.size}?`, 'They can ask again after a while.', [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Reject', style: 'destructive', onPress: () => onDecide([...selected], false) },
        ]);

  const bar = selected.size > 0 && (
    <View
      style={[styles.bar, { bottom: Math.max(insets.bottom, 16) + 8, backgroundColor: theme.surface, borderColor: theme.border }]}
      accessibilityRole="toolbar"
      accessibilityLabel={`${selected.size} selected`}
    >
      <Text style={[styles.barText, { color: theme.text }]}>{selected.size} selected</Text>
      <TouchableOpacity
        style={[styles.barButton, { borderColor: theme.borderStrong, borderWidth: 1.5 }]}
        onPress={() => confirmBulk(false)}
        disabled={decide.isPending}
        accessibilityRole="button"
      >
        <Text style={[kit.buttonText, { color: theme.text }]}>Reject</Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[styles.barButton, { backgroundColor: theme.primary }, (decide.isPending || full) && kit.dimmed]}
        onPress={() => confirmBulk(true)}
        disabled={decide.isPending || full}
        accessibilityRole="button"
      >
        {decide.isPending ? <ActivityIndicator color={theme.onPrimary} /> : <Text style={[kit.buttonText, { color: theme.onPrimary }]}>Approve</Text>}
      </TouchableOpacity>
    </View>
  );

  return (
    <ManagePage title={`Requests (${event.pending_requests ?? 0})`} footer={bar} footerSpace={selected.size ? 80 : 0}>
      <JoinRequestsCard selected={selected} onSelect={select} onDecide={onDecide} deciding={decide.isPending} full={full} />
    </ManagePage>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: 10,
    right: 10,
    padding: 12,
    borderRadius: 24,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    elevation: 8,
  },
  barText: { ...font('extrabold', 14), flex: 1, paddingLeft: 6 },
  barButton: { height: 42, paddingHorizontal: 18, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
});
