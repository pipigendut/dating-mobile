import React, { useState } from 'react';
import { AccessibilityInfo, Modal, Pressable, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useQueryClient } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Clipboard from 'expo-clipboard';
import { CircleAlert, X } from 'lucide-react-native';

import { Button } from '../../../shared/components/ui/Button';
import { KeyboardSheet } from '../../../shared/components/KeyboardSheet';
import { useTheme } from '../../../shared/hooks/useTheme';
import { font } from '../../../shared/theme/theme';
import { eventApi, eventKeys } from '../../../services/api/event';
import { CODE_LENGTH, codeInput } from '../inviteCode';

/**
 * Join with a code: the 8 characters an organizer gave out. A code that
 * leads somewhere opens the event, to request to join; one that does not
 * says so here.
 */
export default function JoinCodeSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const queryClient = useQueryClient();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [finding, setFinding] = useState(false);
  const complete = code.replace('-', '').length === CODE_LENGTH;

  const close = () => {
    setCode('');
    setError(null);
    onClose();
  };
  const say = (message: string) => {
    setError(message);
    // iOS does not read out a view that appears with the alert role.
    AccessibilityInfo.announceForAccessibility(message);
  };
  const find = async () => {
    if (!complete || finding) return;
    setFinding(true);
    setError(null);
    try {
      const event = await eventApi.previewCode(code);
      queryClient.setQueryData(eventKeys.code(code), event);
      close();
      navigation.navigate('EventCode', { code });
    } catch (err: any) {
      say(
        err?.response?.status === 404
          ? "This code doesn't match any event. Check it, or ask the organizer: they may have made a new one."
          : err?.response?.status === 429
            ? 'Too many tries. Wait a minute, then try again.'
            : 'Could not check the code. Please try again.'
      );
    } finally {
      setFinding(false);
    }
  };
  const paste = async () => {
    const text = await Clipboard.getStringAsync().catch(() => '');
    if (text) {
      setCode(codeInput(text));
      setError(null);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" statusBarTranslucent navigationBarTranslucent onRequestClose={close}>
      <KeyboardSheet style={styles.overlay}>
        <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }]} onPress={close} accessibilityRole="button" accessibilityLabel="Close" />
        <View
          style={[styles.sheet, { backgroundColor: colors.surface, borderColor: colors.border, paddingBottom: Math.max(insets.bottom, 20) + 14 }]}
          accessibilityViewIsModal
        >
          <View style={[styles.grabber, { backgroundColor: colors.border }]} />
          <View style={styles.header}>
            <View style={styles.headerText}>
              <Text style={[styles.title, { color: colors.text }]} accessibilityRole="header">
                Enter invite code
              </Text>
              <Text style={[styles.help, { color: colors.textSecondary }]}>The 8 characters the organizer gave you.</Text>
            </View>
            <TouchableOpacity
              style={[styles.closeButton, { backgroundColor: colors.surface2, borderColor: colors.border }]}
              onPress={close}
              hitSlop={4}
              accessibilityRole="button"
              accessibilityLabel="Close"
            >
              <X size={16} color={colors.text} strokeWidth={2.6} />
            </TouchableOpacity>
          </View>
          <TextInput
            value={code}
            onChangeText={(text) => {
              setCode(codeInput(text));
              setError(null);
            }}
            onSubmitEditing={find}
            placeholder="XXXX-XXXX"
            placeholderTextColor={colors.textSecondary}
            autoCapitalize="characters"
            autoCorrect={false}
            spellCheck={false}
            autoComplete="off"
            autoFocus
            maxLength={CODE_LENGTH + 1}
            returnKeyType="go"
            accessibilityLabel="Invite code"
            accessibilityHint={error ?? undefined}
            style={[styles.input, { backgroundColor: colors.background, borderColor: error ? colors.error : colors.border, color: colors.text }]}
          />
          {error && (
            <View style={styles.error} accessibilityRole="alert" accessibilityLiveRegion="assertive">
              <CircleAlert size={16} color={colors.error} strokeWidth={2.2} />
              <Text style={[styles.errorText, { color: colors.error }]}>{error}</Text>
            </View>
          )}
          <TouchableOpacity
            onPress={paste}
            style={[styles.paste, { backgroundColor: colors.surface2 }]}
            accessibilityRole="button"
            accessibilityLabel="Paste the code"
          >
            <Text style={[styles.pasteText, { color: colors.text }]}>Paste</Text>
          </TouchableOpacity>
          <Button title="Find the event" onPress={find} disabled={!complete} loading={finding} />
        </View>
      </KeyboardSheet>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: 28, borderTopRightRadius: 28, borderWidth: 1, paddingHorizontal: 20, paddingTop: 10, gap: 14 },
  grabber: { width: 40, height: 5, borderRadius: 999, alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  headerText: { flex: 1, gap: 4 },
  title: { ...font('extrabold', 22, 28) },
  help: { ...font('medium', 14, 20) },
  closeButton: { width: 34, height: 34, borderRadius: 999, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  input: { ...font('extrabold', 26, 32), height: 64, borderRadius: 18, borderWidth: 1.5, textAlign: 'center', letterSpacing: 4 },
  error: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginTop: -4 },
  errorText: { ...font('semibold', 13, 18), flex: 1 },
  paste: { height: 48, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  pasteText: { ...font('extrabold', 15) },
});
