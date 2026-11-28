import React, { useEffect, useState } from 'react';
import { AccessibilityInfo, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { CircleAlert, Crown, Gift, Star, Ticket, X, Zap } from 'lucide-react-native';
import { Button } from '../../../shared/components/ui/Button';
import { useTheme } from '../../../shared/hooks/useTheme';
import { Colors, font, radius } from '../../../shared/theme/theme';
import { RedeemCodeResponse, RewardLine, redeemErrorMessage, rewardLines, useRedeemCode } from '../../../services/api/promotion';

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
        <KeyboardAvoidingView behavior="padding" style={styles.overlay}>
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
        </KeyboardAvoidingView>
      )}
    </Modal>
  );
}

interface RedeemSuccessProps {
  result: RedeemCodeResponse;
  colors: Colors;
  insets: { top: number; bottom: number };
  onDone: () => void;
}

function RedeemSuccess({ result, colors, insets, onDone }: RedeemSuccessProps) {
  const lines = rewardLines(result.rewards);

  return (
    <View style={[styles.success, { backgroundColor: colors.background }]}>
      <LinearGradient
        colors={[colors.primarySoft, colors.background]}
        style={styles.successGlow}
        pointerEvents="none"
      />
      <TouchableOpacity
        style={[styles.successClose, { top: insets.top + 12, backgroundColor: colors.surface2, borderColor: colors.border }]}
        onPress={onDone}
        accessibilityRole="button"
        accessibilityLabel="Close"
      >
        <X size={20} color={colors.text} strokeWidth={2.6} />
      </TouchableOpacity>

      <ScrollView
        contentContainerStyle={[styles.successContent, { paddingTop: insets.top + 88, paddingBottom: Math.max(insets.bottom, 20) + 16 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.giftBadge, { backgroundColor: colors.primary, borderColor: colors.white, shadowColor: colors.primary }]}>
          <Gift size={42} color={colors.white} />
        </View>
        <Text style={[styles.eyebrow, { color: colors.primaryText }]}>Code redeemed</Text>
        <Text style={[styles.promotion, { color: colors.text }]} accessibilityRole="header">{result.promotion}</Text>
        {!!result.description && (
          <Text style={[styles.description, { color: colors.textSecondary }]}>{result.description}</Text>
        )}

        <View style={[styles.rewards, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.label, styles.rewardsLabel, { color: colors.textSecondary }]} accessibilityRole="header">You got</Text>
          {lines.map((line, i) => (
            <View
              key={i}
              style={[styles.reward, i > 0 && { borderTopWidth: 1, borderTopColor: colors.border }]}
              accessible
              accessibilityLabel={line.detail ? `${line.title}, ${line.detail}` : line.title}
            >
              <RewardIcon icon={line.icon} colors={colors} />
              <Text style={[styles.rewardTitle, { color: colors.text }]}>{line.title}</Text>
              {line.detail && <Text style={[styles.rewardDetail, { color: colors.textSecondary }]}>{line.detail}</Text>}
            </View>
          ))}
        </View>

        <View style={styles.push} />
        <Button title="Done" onPress={onDone} style={styles.bigButton} textStyle={styles.bigButtonText} />
      </ScrollView>
    </View>
  );
}

function RewardIcon({ icon, colors }: { icon: RewardLine['icon']; colors: Colors }) {
  if (icon === 'crush') {
    return (
      <View style={[styles.rewardIcon, { backgroundColor: colors.crushSoft }]}>
        <Star size={18} color={colors.crushText} fill={colors.crushText} />
      </View>
    );
  }
  return (
    <View style={[styles.rewardIcon, { backgroundColor: colors.amberSoft }]}>
      {icon === 'plan'
        ? <Crown size={20} color={colors.amber} fill={colors.amber} />
        : <Zap size={20} color={colors.amber} fill={colors.amber} />}
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    paddingTop: 10,
    paddingHorizontal: 20,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    borderTopWidth: 1,
    gap: 18,
  },
  grabber: {
    width: 38,
    height: 5,
    borderRadius: radius.pill,
    alignSelf: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
  },
  headerIcon: {
    width: 48,
    height: 48,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    flex: 1,
    gap: 4,
    paddingTop: 2,
  },
  title: {
    ...font('extrabold', 22, 28),
    letterSpacing: -0.3,
  },
  help: {
    ...font('regular', 14, 20),
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  field: {
    gap: 8,
  },
  label: {
    ...font('bold', 12, 16),
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  input: {
    height: 66,
    paddingHorizontal: 18,
    borderRadius: 20,
    borderWidth: 1.5,
    textAlign: 'center',
  },
  inputFilled: {
    ...font('extrabold', 24),
    letterSpacing: 3,
  },
  inputEmpty: {
    ...font('semibold', 18),
    letterSpacing: 0.5,
  },
  error: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 2,
  },
  errorText: {
    ...font('semibold', 14, 20),
    flexShrink: 1,
  },
  bigButton: {
    height: 56,
  },
  bigButtonText: {
    ...font('extrabold', 17),
  },
  fine: {
    ...font('regular', 12, 17),
    textAlign: 'center',
  },
  success: {
    flex: 1,
  },
  successGlow: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    height: '60%',
  },
  successClose: {
    position: 'absolute',
    right: 16,
    zIndex: 1,
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  successContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  giftBadge: {
    width: 96,
    height: 96,
    borderRadius: radius.pill,
    borderWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.45,
    shadowRadius: 20,
    elevation: 8,
  },
  eyebrow: {
    ...font('extrabold', 13, 18),
    letterSpacing: 1.4,
    textTransform: 'uppercase',
    marginTop: 26,
  },
  promotion: {
    ...font('extrabold', 32, 38),
    letterSpacing: -0.8,
    textAlign: 'center',
    marginTop: 8,
  },
  description: {
    ...font('regular', 15, 21),
    textAlign: 'center',
    marginTop: 8,
  },
  rewards: {
    alignSelf: 'stretch',
    marginTop: 26,
    padding: 4,
    borderRadius: radius.section,
    borderWidth: 1,
  },
  rewardsLabel: {
    paddingTop: 12,
    paddingHorizontal: 12,
    paddingBottom: 4,
  },
  reward: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 12,
  },
  rewardIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rewardTitle: {
    ...font('extrabold', 16, 22),
    flex: 1,
  },
  rewardDetail: {
    ...font('semibold', 13, 18),
  },
  push: {
    flexGrow: 1,
    minHeight: 24,
  },
});
