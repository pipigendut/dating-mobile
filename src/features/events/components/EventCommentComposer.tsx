/** Comment box pinned to the bottom of an event profile, with the "Replying to" pill. */
import React from 'react';
import { ActivityIndicator, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Send, X } from 'lucide-react-native';

import type { EventComment } from '../../../services/api/event';
import { font } from '../../../shared/theme/theme';
import { alpha, type EventTheme } from '../theme';

const MAX_COMMENT = 1000;

interface Props {
  theme: EventTheme;
  bottomInset: number;
  profileName: string;
  replyTo: EventComment | null;
  draft: string;
  setDraft: (text: string) => void;
  isSending: boolean;
  onSubmit: () => void;
  onCancelReply: () => void;
  onHeight: (height: number) => void;
}

export default function EventCommentComposer({
  theme,
  bottomInset,
  profileName,
  replyTo,
  draft,
  setDraft,
  isSending,
  onSubmit,
  onCancelReply,
  onHeight,
}: Props) {
  return (
    <View style={styles.composer} onLayout={(e) => onHeight(e.nativeEvent.layout.height)}>
      <LinearGradient
        colors={[alpha(theme.background, 0), theme.background]}
        locations={[0, 0.4]}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />
      <View style={{ paddingBottom: Math.max(bottomInset, 16) + 10 }}>
        {replyTo && (
          <View style={[styles.replying, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={[styles.replyingText, { color: theme.textSecondary }]} numberOfLines={1}>
              Replying to {replyTo.author.name}
            </Text>
            <TouchableOpacity onPress={onCancelReply} style={styles.replyingClose} accessibilityRole="button" accessibilityLabel="Cancel reply">
              <X size={16} color={theme.textSecondary} strokeWidth={2.4} />
            </TouchableOpacity>
          </View>
        )}
        <View style={styles.inputRow}>
          <View style={[styles.inputPill, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <TextInput
              style={[styles.input, { color: theme.text }]}
              placeholder={replyTo ? 'Write a reply' : `Comment on ${profileName}'s profile`}
              placeholderTextColor={theme.textSecondary}
              value={draft}
              onChangeText={setDraft}
              maxLength={MAX_COMMENT}
              multiline
              accessibilityLabel="Comment"
            />
          </View>
          <TouchableOpacity
            style={[styles.send, { backgroundColor: theme.primary, shadowColor: theme.primary }, !draft.trim() && styles.dimmed]}
            disabled={!draft.trim() || isSending}
            onPress={onSubmit}
            accessibilityRole="button"
            accessibilityLabel="Post comment"
            accessibilityState={{ disabled: !draft.trim(), busy: isSending }}
          >
            {isSending ? <ActivityIndicator color={theme.onPrimary} /> : <Send size={20} color={theme.onPrimary} strokeWidth={2.2} />}
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  dimmed: { opacity: 0.45 },
  composer: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingTop: 30, paddingHorizontal: 10 },
  replying: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    alignSelf: 'flex-start',
    maxWidth: '100%',
    minHeight: 36,
    paddingLeft: 14,
    borderRadius: 999,
    borderWidth: 1,
    marginBottom: 8,
  },
  replyingText: { ...font('semibold', 13), flexShrink: 1 },
  replyingClose: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  inputRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  inputPill: { flex: 1, minHeight: 48, borderRadius: 24, borderWidth: 1, paddingHorizontal: 16, justifyContent: 'center' },
  input: { ...font('medium', 15, 20), paddingTop: 13, paddingBottom: 13, maxHeight: 120 },
  send: {
    width: 48,
    height: 48,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOpacity: 0.35,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
});
