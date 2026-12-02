import React from 'react';
import { ActivityIndicator, Share, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';

import { font } from '../../../shared/theme/theme';
import { showAlert } from '../../../shared/alert/showAlert';
import { eventInsideApi, useEventMutation, useInviteCode } from '../../../services/api/event';
import { apiMessage } from '../../../lib/apiError';
import { useToastStore } from '../../../store/useToastStore';
import { useEventContext } from '../EventThemeContext';

/**
 * The event's invite code, for organizers to hand out: whoever types it in
 * the app (Events → Join with a code) can ask to join, and organizers
 * approve them under Requests. A new code stops the old one.
 */
export default function InviteCodeCard() {
  const { event, theme } = useEventContext();
  const { data, isLoading, error } = useInviteCode(event.id, true);
  const renew = useEventMutation(event.id, () => eventInsideApi.newInviteCode(event.id));
  const code = data?.code;

  const copy = async () => {
    if (!code) return;
    await Clipboard.setStringAsync(code);
    useToastStore.getState().showToast('Code copied', 'success');
  };
  // Only the code and how to use it: no link.
  const share = () => {
    if (code) {
      Share.share({ message: `Join ${event.title} on Swipee: open Events, tap Join with a code, and enter ${code}` }).catch(() => undefined);
    }
  };
  const confirmRenew = () =>
    showAlert('Make a new code?', 'The current code stops working. Requests already made stay.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'New code',
        style: 'destructive',
        onPress: () =>
          renew.mutate(undefined, {
            onSuccess: () => useToastStore.getState().showToast('New code ready', 'success'),
            onError: (err) => showAlert('Could not make a new code', apiMessage(err, 'Please try again.')),
          }),
      },
    ]);

  return (
    <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <Text style={[styles.label, { color: theme.textSecondary }]} accessibilityRole="header">
        Invite code
      </Text>
      <View style={[styles.code, { backgroundColor: theme.background, borderColor: theme.borderStrong }]}>
        {isLoading || renew.isPending ? (
          <ActivityIndicator color={theme.text} />
        ) : (
          <Text
            style={[code ? styles.codeText : styles.problem, { color: code ? theme.text : theme.textSecondary }]}
            selectable
            accessibilityLabel={code ? `Invite code ${code.split('').join(' ')}` : undefined}
          >
            {code ?? apiMessage(error, 'Could not load the code')}
          </Text>
        )}
      </View>
      <View style={styles.actions}>
        <TouchableOpacity
          style={[styles.button, styles.outline, { borderColor: theme.borderStrong }, !code && styles.dimmed]}
          onPress={copy}
          disabled={!code}
          accessibilityRole="button"
        >
          <Text style={[styles.buttonText, { color: theme.text }]}>Copy</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.button, { backgroundColor: theme.primary }, !code && styles.dimmed]}
          onPress={share}
          disabled={!code}
          accessibilityRole="button"
        >
          <Text style={[styles.buttonText, { color: theme.onPrimary }]}>Share</Text>
        </TouchableOpacity>
      </View>
      <Text style={[styles.note, { color: theme.textSecondary }]}>
        Anyone with the code can ask to join from Events → Join with a code. You approve them under Requests.
      </Text>
      <TouchableOpacity onPress={confirmRenew} disabled={renew.isPending} style={styles.renew} accessibilityRole="button">
        <Text style={[styles.renewText, { color: theme.textSecondary }]}>Make a new code (this one stops working)</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 22, borderWidth: 1, padding: 18, gap: 12 },
  label: { ...font('bold', 12), letterSpacing: 1, textTransform: 'uppercase' },
  code: { minHeight: 72, borderRadius: 18, borderWidth: 1, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  codeText: { ...font('extrabold', 32, 40), letterSpacing: 4 },
  problem: { ...font('medium', 14, 20), textAlign: 'center' },
  actions: { flexDirection: 'row', gap: 8 },
  button: { flex: 1, height: 48, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  outline: { borderWidth: 1.5 },
  dimmed: { opacity: 0.45 },
  buttonText: { ...font('extrabold', 15) },
  note: { ...font('medium', 13, 18) },
  renew: { height: 36, alignItems: 'center', justifyContent: 'center' },
  renewText: { ...font('bold', 14), textDecorationLine: 'underline' },
});
