import React from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Clock } from 'lucide-react-native';

import { font } from '../../../shared/theme/theme';
import { JoinRequestState, retryLabel } from '../../../services/api/event';
import { EventTheme } from '../theme';

/**
 * Asking to join an event, in its colors: Request to join; Requested (with
 * Cancel request); or, after a rejection, the time it can be asked again.
 * With `explain`, a line under it says what happens.
 */
export default function JoinRequestButton({
  theme,
  request,
  busy,
  onRequest,
  onCancel,
  explain = false,
}: {
  theme: EventTheme;
  /** The user's request, if pending or rejected within the cooldown. */
  request?: JoinRequestState;
  busy: boolean;
  onRequest: () => void;
  onCancel?: () => void;
  explain?: boolean;
}) {
  if (request?.status === 'pending') {
    return (
      <View style={styles.block}>
        <View style={[styles.button, { backgroundColor: theme.primarySoft }]} accessibilityRole="text">
          <Clock size={16} color={theme.text} strokeWidth={2.4} />
          <Text style={[styles.text, { color: theme.text }]}>Requested</Text>
        </View>
        {onCancel && (
          <TouchableOpacity onPress={onCancel} disabled={busy} style={styles.link} accessibilityRole="button" hitSlop={6}>
            {busy ? (
              <ActivityIndicator color={theme.textSecondary} />
            ) : (
              <Text style={[styles.linkText, { color: theme.textSecondary }]}>Cancel request</Text>
            )}
          </TouchableOpacity>
        )}
      </View>
    );
  }
  if (request?.status === 'rejected' && request.retry_at) {
    return (
      <View style={styles.block}>
        <View style={[styles.button, styles.outline, styles.dimmed, { borderColor: theme.borderStrong }]} accessibilityRole="text">
          <Text style={[styles.text, { color: theme.text }]}>Request again at {retryLabel(request.retry_at)}</Text>
        </View>
        {explain && (
          <Text style={[styles.note, { color: theme.textSecondary }]}>
            The organizers didn&apos;t approve your request. You can ask again later.
          </Text>
        )}
      </View>
    );
  }
  return (
    <View style={styles.block}>
      <TouchableOpacity
        style={[styles.button, { backgroundColor: theme.primary }]}
        onPress={onRequest}
        disabled={busy}
        accessibilityRole="button"
        accessibilityState={{ busy }}
      >
        {busy ? (
          <ActivityIndicator color={theme.onPrimary} />
        ) : (
          <Text style={[styles.text, { color: theme.onPrimary }]}>Request to join</Text>
        )}
      </TouchableOpacity>
      {explain && <Text style={[styles.note, { color: theme.textSecondary }]}>The organizers decide. We&apos;ll let you know.</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: 8 },
  button: { height: 48, borderRadius: 999, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' },
  outline: { borderWidth: 1.5 },
  dimmed: { opacity: 0.55 },
  text: { ...font('extrabold', 15) },
  link: { height: 36, alignItems: 'center', justifyContent: 'center' },
  linkText: { ...font('bold', 14), textDecorationLine: 'underline' },
  note: { ...font('medium', 13, 18), textAlign: 'center' },
});
