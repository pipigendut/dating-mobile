import React from 'react';
import { ActivityIndicator, Linking, Modal, Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CircleAlert, X } from 'lucide-react-native';

import { Button } from '../../../shared/components/ui/Button';
import { useTheme } from '../../../shared/hooks/useTheme';
import { font, radius } from '../../../shared/theme/theme';
import { StorePurchasePhase, useRestorePurchases } from '../../../services/purchases/useStore';
import { storeState } from '../../../services/purchases/store';
import { useToastStore } from '../../../store/useToastStore';
import { PRIVACY_URL, TERMS_URL } from '../legal';

/** A sheet that sells something: plans, Boosts, Crushes. */
export function BuySheet({ visible, onClose, children }: { visible: boolean; onClose: () => void; children: React.ReactNode }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable
          style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }]}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Close"
        />
        <View style={[styles.sheet, { backgroundColor: colors.surface, borderColor: colors.border, maxHeight: '92%' }]} accessibilityViewIsModal>
          <ScrollView
            contentContainerStyle={[styles.content, { paddingBottom: Math.max(insets.bottom, 20) + 10 }]}
            showsVerticalScrollIndicator={false}
          >
            <View style={[styles.grabber, { backgroundColor: colors.border }]} />
            {children}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

export function CloseButton({ onPress }: { onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <TouchableOpacity
      style={[styles.close, { backgroundColor: colors.surface2, borderColor: colors.border }]}
      onPress={onPress}
      hitSlop={4}
      accessibilityRole="button"
      accessibilityLabel="Close"
    >
      <X size={16} color={colors.text} strokeWidth={2.6} />
    </TouchableOpacity>
  );
}

/** A small badge on a choice: "SAVE 30%". */
export function Badge({ label, centered }: { label: string; centered?: boolean }) {
  return (
    <View style={[styles.badgeRow, centered ? styles.badgeCentered : styles.badgeRight]} pointerEvents="none">
      <View style={styles.badge}>
        <Text style={styles.badgeText} numberOfLines={1}>{label}</Text>
      </View>
    </View>
  );
}

/** What a store purchase is doing, under the buy button; nothing while idle. */
export function StorePhaseNote({ state, onDismiss }: { state: StorePurchasePhase; onDismiss: () => void }) {
  const { colors } = useTheme();
  switch (state.phase) {
    case 'confirming':
      return (
        <View style={[styles.note, { backgroundColor: colors.surface2 }]} accessibilityLiveRegion="polite">
          <ActivityIndicator size="small" color={colors.text} />
          <Text style={[styles.noteText, { color: colors.text }]}>Confirming your purchase…</Text>
        </View>
      );
    case 'slow':
    case 'pending':
      return (
        <View style={[styles.noteBlock, { backgroundColor: colors.surface2 }]} accessibilityLiveRegion="polite">
          <Text style={[styles.noteText, { color: colors.text }]}>
            {state.phase === 'slow'
              ? "Your purchase went through. It may take a minute to show up: we'll add it as soon as the store confirms it."
              : "Your purchase is waiting for approval. We'll add it once the store approves it."}
          </Text>
          <Button title="OK" variant="secondary" onPress={onDismiss} style={styles.noteButton} />
        </View>
      );
    case 'error':
      return (
        <View style={[styles.note, { backgroundColor: colors.primarySoft }]} accessibilityRole="alert">
          <CircleAlert size={16} color={colors.primaryText} strokeWidth={2.4} />
          <Text style={[styles.noteText, { color: colors.primaryText }]}>{state.message}</Text>
        </View>
      );
    default:
      return null;
  }
}

/** Why nothing can be bought here (no store set up, the store unreachable…). */
export function Unavailable({ reason }: { reason: string }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.note, { backgroundColor: colors.surface2 }]}>
      <CircleAlert size={16} color={colors.textSecondary} strokeWidth={2.4} />
      <Text style={[styles.noteText, { color: colors.textSecondary }]}>{reason}</Text>
    </View>
  );
}

/** What a store subscription commits to, with the Terms and Privacy links and Restore purchases. */
export function RenewalTerms() {
  const { colors } = useTheme();
  const restore = useRestorePurchases();
  const showToast = useToastStore((s) => s.showToast);
  if (!storeState.available) return null;
  const where = storeState.name === 'App Store' ? 'your Apple ID settings' : 'Google Play';

  const onRestore = () =>
    restore.mutate(undefined, {
      onSuccess: () => showToast('Purchases restored', 'success'),
      onError: (e) => showToast((e as Error).message || "Couldn't restore purchases", 'error'),
    });

  return (
    <View style={styles.terms}>
      <Text style={[styles.fine, { color: colors.textSecondary }]}>
        Renews until you cancel in {where}.{' '}
        <Text style={[styles.fineLink, { color: colors.text }]} onPress={() => Linking.openURL(TERMS_URL)} accessibilityRole="link">Terms</Text>
        {' · '}
        <Text style={[styles.fineLink, { color: colors.text }]} onPress={() => Linking.openURL(PRIVACY_URL)} accessibilityRole="link">Privacy</Text>
      </Text>
      <TouchableOpacity onPress={onRestore} disabled={restore.isPending} accessibilityRole="button" style={styles.restore}>
        {restore.isPending ? (
          <ActivityIndicator size="small" color={colors.text} />
        ) : (
          <Text style={[styles.restoreText, { color: colors.text }]}>Restore purchases</Text>
        )}
      </TouchableOpacity>
    </View>
  );
}

export const sheetStyles = StyleSheet.create({
  h2: { ...font('extrabold', 22, 28), letterSpacing: -0.3 },
  muted: { ...font('regular', 14, 20) },
  fine: { ...font('regular', 12, 17), textAlign: 'center' },
  bigButton: { height: 54 },
  bigButtonText: { ...font('extrabold', 16) },
  option: { borderRadius: 18, borderWidth: 1.5 },
  radio: { width: 20, height: 20, borderRadius: radius.pill, borderWidth: 2 },
  radioOn: { borderWidth: 6 },
});

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: 30, borderTopRightRadius: 30, borderTopWidth: 1, overflow: 'hidden' },
  content: { paddingTop: 10, paddingHorizontal: 20, gap: 16 },
  grabber: { width: 38, height: 5, borderRadius: radius.pill, alignSelf: 'center' },
  close: { width: 36, height: 36, borderRadius: radius.pill, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  badgeRow: { position: 'absolute', top: -10 },
  badgeRight: { right: 14 },
  badgeCentered: { left: 0, right: 0, alignItems: 'center' },
  badge: { height: 20, paddingHorizontal: 8, borderRadius: radius.pill, backgroundColor: '#4ADE80', justifyContent: 'center' },
  badgeText: { ...font('extrabold', 11), color: '#17181C', letterSpacing: 0.3 },
  note: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 16 },
  noteBlock: { gap: 12, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 16 },
  noteText: { ...font('semibold', 13, 19), flexShrink: 1 },
  noteButton: { height: 42 },
  terms: { gap: 8, alignItems: 'center' },
  fine: sheetStyles.fine,
  fineLink: { ...font('semibold', 12, 17), textDecorationLine: 'underline' },
  restore: { minHeight: 28, justifyContent: 'center' },
  restoreText: { ...font('bold', 14), textDecorationLine: 'underline' },
});
