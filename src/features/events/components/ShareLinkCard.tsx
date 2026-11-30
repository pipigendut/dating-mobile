import React from 'react';
import { ActivityIndicator, Share, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Link2 } from 'lucide-react-native';

import { font } from '../../../shared/theme/theme';
import { showAlert } from '../../../shared/alert/showAlert';
import { apiMessage, eventInsideApi, useEventMutation, useShareLink } from '../../../services/api/event';
import { useToastStore } from '../../../store/useToastStore';
import { useEventContext } from '../EventThemeContext';

/**
 * The event's share link, for organizers to post anywhere: whoever opens it
 * can ask to join, and organizers approve them under Requests. A new link
 * stops the old one.
 */
export default function ShareLinkCard() {
  const { event, theme } = useEventContext();
  const { data, isLoading, error } = useShareLink(event.id, true);
  const renew = useEventMutation(event.id, () => eventInsideApi.newShareLink(event.id));
  const url = data?.url;

  const copy = async () => {
    if (!url) return;
    await Clipboard.setStringAsync(url);
    useToastStore.getState().showToast('Link copied', 'success');
  };
  const share = () => {
    if (url) Share.share({ message: `Join ${event.title} on Swipee: ${url}` }).catch(() => undefined);
  };
  const confirmRenew = () =>
    showAlert('Make a new link?', 'The current link stops working. Requests already made stay.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'New link',
        style: 'destructive',
        onPress: () =>
          renew.mutate(undefined, {
            onSuccess: () => useToastStore.getState().showToast('New link ready', 'success'),
            onError: (err) => showAlert('Could not make a new link', apiMessage(err, 'Please try again.')),
          }),
      },
    ]);

  return (
    <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <Text style={[styles.label, { color: theme.textSecondary }]} accessibilityRole="header">
        Share link
      </Text>
      <View style={[styles.link, { backgroundColor: theme.background, borderColor: theme.border }]}>
        <Link2 size={16} color={theme.text} strokeWidth={2.2} />
        {isLoading || renew.isPending ? (
          <ActivityIndicator color={theme.text} />
        ) : (
          <Text style={[styles.url, { color: theme.text }]} numberOfLines={1} selectable>
            {url ? url.replace(/^https?:\/\//, '') : apiMessage(error, 'Could not load the link')}
          </Text>
        )}
      </View>
      <View style={styles.actions}>
        <TouchableOpacity
          style={[styles.button, styles.outline, { borderColor: theme.borderStrong }, !url && styles.dimmed]}
          onPress={copy}
          disabled={!url}
          accessibilityRole="button"
        >
          <Text style={[styles.buttonText, { color: theme.text }]}>Copy</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.button, { backgroundColor: theme.primary }, !url && styles.dimmed]}
          onPress={share}
          disabled={!url}
          accessibilityRole="button"
        >
          <Text style={[styles.buttonText, { color: theme.onPrimary }]}>Share</Text>
        </TouchableOpacity>
      </View>
      <Text style={[styles.note, { color: theme.textSecondary }]}>
        Anyone with the link can ask to join; you approve them under Requests.
      </Text>
      <TouchableOpacity onPress={confirmRenew} disabled={renew.isPending} style={styles.renew} accessibilityRole="button">
        <Text style={[styles.renewText, { color: theme.textSecondary }]}>Make a new link (this one stops working)</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 22, borderWidth: 1, padding: 18, gap: 10 },
  label: { ...font('bold', 12), letterSpacing: 1, textTransform: 'uppercase' },
  link: { height: 48, borderRadius: 999, borderWidth: 1, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 8 },
  url: { ...font('semibold', 14), flex: 1, minWidth: 0 },
  actions: { flexDirection: 'row', gap: 8 },
  button: { flex: 1, height: 48, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  outline: { borderWidth: 1.5 },
  dimmed: { opacity: 0.45 },
  buttonText: { ...font('extrabold', 15) },
  note: { ...font('medium', 13, 18) },
  renew: { height: 36, alignItems: 'center', justifyContent: 'center' },
  renewText: { ...font('bold', 14), textDecorationLine: 'underline' },
});
