import React, { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { KeyboardSheet } from './KeyboardSheet';
import { Check, Flag, X } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { isAlreadyReported, MAX_REPORT_DETAILS, REPORT_REASONS, ReportReason, useReport } from '../../services/api/report';
import { eventInsideApi } from '../../services/api/event';
import { ReportTarget, useReportStore } from '../../store/useReportStore';
import { useToastStore } from '../../store/useToastStore';
import { useTheme } from '../hooks/useTheme';

/**
 * The report sheet, mounted once at the app root and opened with
 * useReportStore from anywhere.
 */
export default function ReportSheet() {
  const target = useReportStore((s) => s.target);
  const close = useReportStore((s) => s.close);
  if (!target) return null;

  return (
    <Modal visible transparent animationType="slide" onRequestClose={close}>
      <KeyboardSheet style={styles.overlay}>
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          onPress={close}
          accessibilityLabel="Close"
        />
        <ReportForm target={target} onClose={close} />
      </KeyboardSheet>
    </Modal>
  );
}

/**
 * The report form: a reason, optional details, and "also block" (on by
 * default). Rendered by ReportSheet, or inside another screen's own modal
 * (iOS cannot always show a modal on top of another one). Give it a `key` per
 * target so each report starts fresh.
 */
export function ReportForm({ target, onClose }: { target: ReportTarget; onClose: () => void }) {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const report = useReport();

  const [reason, setReason] = useState<ReportReason | null>(null);
  const [details, setDetails] = useState('');
  // There is no blocking inside events.
  const canBlock = !target.eventId;
  const [alsoBlock, setAlsoBlock] = useState(canBlock);
  const [sendingComment, setSendingComment] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const who = target.name || (target.isGroup ? 'this group' : 'this person');
  const needsDetails = reason === 'other' && details.trim() === '';
  const busy = report.isPending || sendingComment;
  const canSubmit = !!reason && !needsDetails && !busy;

  const failed = (err: any) => {
    if (isAlreadyReported(err)) {
      // One open report per person: say so, and keep a block asked for.
      const onBlocked = alsoBlock && !target.eventId ? target.onBlocked : undefined;
      onClose();
      useToastStore
        .getState()
        .showToast(
          `You already reported ${who}. Our team is reviewing it.${onBlocked ? ` ${who} is blocked.` : ''}`,
          'info'
        );
      onBlocked?.();
      return;
    }
    const status = err?.response?.status;
    setError(
      status === 429
        ? 'You have sent many reports recently. Please try again later.'
        : err?.response?.data?.message || 'Could not send the report. Please try again.'
    );
  };

  const submit = () => {
    if (!reason || !canSubmit) return;
    setError(null);
    // A comment in an event has its own endpoint (the comment is the evidence).
    if (target.eventId && target.commentId) {
      setSendingComment(true);
      eventInsideApi
        .reportComment(target.eventId, target.commentId, reason, details.trim() || undefined)
        .then(() => {
          onClose();
          useToastStore.getState().showToast('Thanks for reporting. Our team will review it.', 'success');
        })
        .catch(failed)
        .finally(() => setSendingComment(false));
      return;
    }
    report.mutate(
      {
        entity_id: target.entityId,
        reason,
        details: details.trim() || undefined,
        conversation_id: target.conversationId,
        also_block: alsoBlock,
        event_id: target.eventId,
      },
      {
        onSuccess: () => {
          const onBlocked = alsoBlock ? target.onBlocked : undefined;
          onClose();
          useToastStore
            .getState()
            .showToast(
              alsoBlock ? `Thanks for reporting. ${who} is blocked.` : 'Thanks for reporting. Our team will review it.',
              'success'
            );
          onBlocked?.();
        },
        onError: failed,
      }
    );
  };

  return (
    <View
      style={[
        styles.sheet,
        {
          backgroundColor: colors.surface,
          paddingBottom: Math.max(insets.bottom, 16),
        },
      ]}
    >
      <View style={styles.header}>
        <Flag size={20} color={colors.primary} />
        <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
          {target.commentId ? `Report ${who}'s comment` : `Report ${who}`}
        </Text>
        <TouchableOpacity onPress={onClose} hitSlop={12} accessibilityLabel="Close">
          <X size={22} color={colors.textSecondary} />
        </TouchableOpacity>
      </View>
      <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
        {target.commentId
          ? 'Our team reviews every report, with the comment. They will not know who reported them.'
          : target.conversationId
            ? 'Our team reviews every report. The last messages of this chat are included. They will not know who reported them.'
            : target.endedChat
              ? 'Our team reviews every report. Your chat with them is included. They will not know who reported them.'
              : 'Our team reviews every report. If you chatted, recent messages are included, even after an unmatch. They will not know who reported them.'}
      </Text>

      <ScrollView style={styles.body} keyboardShouldPersistTaps="handled">
        {REPORT_REASONS.map((r) => {
          const selected = reason === r.value;
          return (
            <TouchableOpacity
              key={r.value}
              style={[
                styles.reason,
                { borderColor: selected ? colors.primary : colors.border },
                selected && {
                  backgroundColor: isDark ? '#ef44441a' : '#fef2f2',
                },
              ]}
              onPress={() => setReason(r.value)}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
            >
              <View style={styles.reasonText}>
                <Text style={[styles.reasonLabel, { color: colors.text }]}>{r.label}</Text>
                <Text style={[styles.reasonHint, { color: colors.textSecondary }]}>{r.hint}</Text>
              </View>
              <View style={[styles.radio, { borderColor: selected ? colors.primary : colors.border }]}>
                {selected && <Check size={14} color={colors.primary} strokeWidth={3} />}
              </View>
            </TouchableOpacity>
          );
        })}

        {reason && (
          <>
            <Text style={[styles.label, { color: colors.text }]}>
              {reason === 'other' ? 'What happened?' : 'Anything else we should know? (optional)'}
            </Text>
            <TextInput
              style={[styles.input, { color: colors.text, borderColor: colors.border }]}
              value={details}
              onChangeText={setDetails}
              placeholder="Describe what happened"
              placeholderTextColor={colors.textSecondary}
              multiline
              maxLength={MAX_REPORT_DETAILS}
              textAlignVertical="top"
            />
          </>
        )}

        {canBlock && (
          <View style={[styles.blockRow, { borderColor: colors.border }]}>
            <View style={styles.reasonText}>
              <Text style={[styles.reasonLabel, { color: colors.text }]}>Also block {who}</Text>
              <Text style={[styles.reasonHint, { color: colors.textSecondary }]}>
                You will no longer see each other. You can unblock in Settings.
              </Text>
            </View>
            <Switch
              value={alsoBlock}
              onValueChange={setAlsoBlock}
              trackColor={{ true: colors.primary, false: colors.border }}
              accessibilityLabel={`Also block ${who}`}
            />
          </View>
        )}

        {error && <Text style={styles.error}>{error}</Text>}
      </ScrollView>

      <TouchableOpacity
        style={[styles.submit, { backgroundColor: colors.primary, opacity: canSubmit ? 1 : 0.5 }]}
        onPress={submit}
        disabled={!canSubmit}
        accessibilityRole="button"
      >
        {busy ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.submitText}>{alsoBlock ? 'Report and block' : 'Send report'}</Text>
        )}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  sheet: {
    maxHeight: '90%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  title: {
    flex: 1,
    fontSize: 18,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 13,
    lineHeight: 18,
    marginTop: 6,
    marginBottom: 12,
  },
  body: {
    flexGrow: 0,
  },
  reason: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    gap: 12,
  },
  reasonText: {
    flex: 1,
  },
  reasonLabel: {
    fontSize: 15,
    fontWeight: '600',
  },
  reasonHint: {
    fontSize: 12,
    marginTop: 2,
  },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: 8,
    marginBottom: 6,
  },
  input: {
    minHeight: 90,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    fontSize: 15,
  },
  blockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    marginTop: 16,
    paddingTop: 16,
  },
  error: {
    color: '#ef4444',
    fontSize: 13,
    marginTop: 12,
  },
  submit: {
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
  },
  submitText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
});
