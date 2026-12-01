import React, { useEffect, useState } from 'react';
import { AccessibilityInfo, Modal, Pressable, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { KeyboardSheet } from '../../../shared/components/KeyboardSheet';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CircleAlert, Ticket, X } from 'lucide-react-native';
import { Button } from '../../../shared/components/ui/Button';
import { useTheme } from '../../../shared/hooks/useTheme';
import { RedeemCodeResponse, redeemErrorMessage, useRedeemCode } from '../../../services/api/promotion';
import { RedeemSuccess } from './redeem/RedeemSuccess';
import { styles } from './RedeemCodeModal.styles';

interface RedeemCodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** Filled in when opening, e.g. from a redeem link. */
  initialCode?: string;
}

export default function RedeemCodeModal({ isOpen, onClose, initialCode }: RedeemCodeModalProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const redeem = useRedeemCode();
  const [code, setCode] = useState('');
  const [focused, setFocused] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<RedeemCodeResponse | null>(null);

  useEffect(() => {
    if (isOpen && initialCode) setCode(initialCode);
  }, [isOpen, initialCode]);

  const canSubmit = code.trim().length > 0 && !redeem.isPending;

  const close = () => {
    setCode('');
    setError(null);
    setResult(null);
    redeem.reset();
    onClose();
  };

  const submit = () => {
    if (!canSubmit) return;
    setError(null);
    redeem.mutate(code, {
      onSuccess: setResult,
      onError: (err) => {
        const message = redeemErrorMessage(err);
        setError(message);
        // iOS does not read out a view that appears with the alert role.
        AccessibilityInfo.announceForAccessibility(message);
      },
    });
  };

  const inputBorder = error ? colors.error : focused ? colors.textSecondary : colors.border;

  return (
    <Modal
      visible={isOpen}
      transparent
      animationType="slide"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={close}
    >
      {result ? (
        <RedeemSuccess result={result} colors={colors} insets={insets} onDone={close} />
      ) : (
        <KeyboardSheet style={styles.overlay}>
          <Pressable
            style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }]}
            onPress={close}
            accessibilityRole="button"
            accessibilityLabel="Close"
          />
          <View
            style={[styles.sheet, { backgroundColor: colors.surface, borderColor: colors.border, paddingBottom: Math.max(insets.bottom, 20) + 14 }]}
            accessibilityViewIsModal
          >
            <View style={[styles.grabber, { backgroundColor: colors.border }]} />

            <View style={styles.header}>
              <View style={[styles.headerIcon, { backgroundColor: colors.successSoft }]}>
                <Ticket size={24} color={colors.success} />
              </View>
              <View style={styles.headerText}>
                <Text style={[styles.title, { color: colors.text }]} accessibilityRole="header">Redeem a code</Text>
                <Text style={[styles.help, { color: colors.textSecondary }]}>
                  Enter your code to get subscription days, Boosts or Crushes.
                </Text>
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

            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.textSecondary }]} importantForAccessibility="no" accessibilityElementsHidden>
                Code
              </Text>
              <TextInput
                value={code}
                onChangeText={(text) => {
                  setCode(text);
                  setError(null);
                }}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                onSubmitEditing={submit}
                placeholder="e.g. SWIPEE2026"
                placeholderTextColor={colors.textSecondary}
                autoCapitalize="characters"
                autoCorrect={false}
                spellCheck={false}
                autoComplete="off"
                maxLength={64}
                returnKeyType="go"
                accessibilityLabel="Code"
                accessibilityHint={error ?? undefined}
                style={[
                  styles.input,
                  code ? styles.inputFilled : styles.inputEmpty,
                  { backgroundColor: colors.background, borderColor: inputBorder, color: colors.text },
                ]}
              />
              {error && (
                <View style={styles.error} accessibilityRole="alert" accessibilityLiveRegion="assertive">
                  <CircleAlert size={16} color={colors.error} strokeWidth={2.2} />
                  <Text style={[styles.errorText, { color: colors.error }]}>{error}</Text>
                </View>
              )}
            </View>

            <Button
              title="Redeem"
              onPress={submit}
              disabled={!code.trim()}
              loading={redeem.isPending}
              style={styles.bigButton}
              textStyle={styles.bigButtonText}
            />
            <Text style={[styles.fine, { color: colors.textSecondary }]}>Codes come from Swipee promotions and partners.</Text>
          </View>
        </KeyboardSheet>
      )}
    </Modal>
  );
}
