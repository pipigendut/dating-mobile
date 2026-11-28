import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, StyleProp, StyleSheet, Text, TouchableOpacity, View, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Clipboard from 'expo-clipboard';
import { ChevronLeft, Clock, Copy, CreditCard, Landmark, QrCode, Star, Store, Wallet, Zap } from 'lucide-react-native';

import { useTheme } from '../../../shared/hooks/useTheme';
import { Colors, font, radius } from '../../../shared/theme/theme';
import { useToastStore } from '../../../store/useToastStore';
import { ConsumableType, ProductKind } from '../../../shared/types/monetization';
import { OrderStatus, PaymentMethodGroup } from '../../../shared/types/payment';
import { formatCountdown } from '../format';
import { planLook } from '../planLook';

/** The bar on top of a buying page: back, a title and a line under it. */
export function PayTopBar({ title, sub, onBack }: { title: string; sub?: string; onBack: () => void }) {
  const { colors } = useTheme();
  return (
    <View style={styles.topBar}>
      <TouchableOpacity
        style={[styles.back, { backgroundColor: colors.surface, borderColor: colors.border }]}
        onPress={onBack}
        accessibilityRole="button"
        accessibilityLabel="Back"
      >
        <ChevronLeft size={22} color={colors.text} strokeWidth={2.6} />
      </TouchableOpacity>
      <View style={styles.topText}>
        <Text style={[styles.topTitle, { color: colors.text }]} accessibilityRole="header" numberOfLines={1}>
          {title}
        </Text>
        {!!sub && <Text style={[styles.sub, { color: colors.textSecondary }]}>{sub}</Text>}
      </View>
    </View>
  );
}

const STATUS: Record<OrderStatus, { label: string; tone: 'paid' | 'pending' | 'failed' | 'off' }> = {
  pending: { label: 'Pending', tone: 'pending' },
  paid: { label: 'Paid', tone: 'paid' },
  failed: { label: 'Failed', tone: 'failed' },
  expired: { label: 'Expired', tone: 'off' },
  canceled: { label: 'Canceled', tone: 'off' },
  refunded: { label: 'Refunded', tone: 'off' },
};

function chipColors(tone: (typeof STATUS)[OrderStatus]['tone'], colors: Colors) {
  switch (tone) {
    case 'paid':
      return { bg: colors.successSoft, fg: colors.success };
    case 'pending':
      return { bg: colors.amberSoft, fg: colors.amber };
    case 'failed':
      return { bg: colors.primarySoft, fg: colors.primaryText };
    case 'off':
      return { bg: colors.surface2, fg: colors.textSecondary };
  }
}

/** An order's status as a small coloured chip. */
export function StatusChip({ status }: { status: OrderStatus }) {
  const { colors } = useTheme();
  const { label, tone } = STATUS[status];
  const { bg, fg } = chipColors(tone, colors);
  return (
    <View style={[styles.chip, { backgroundColor: bg }]}>
      <Text style={[styles.chipText, { color: fg }]}>{label}</Text>
    </View>
  );
}

/** The icon of what was bought: the plan's gradient, or a Boost or Crush. */
export function ProductIcon({ kind, planName, itemType, size = 40 }: {
  kind: ProductKind;
  planName?: string;
  itemType?: ConsumableType;
  size?: number;
}) {
  const { colors } = useTheme();
  const box = { width: size, height: size, borderRadius: size * 0.3 };
  const glyph = Math.round(size * 0.5);
  if (kind === 'subscription') {
    const { gradient, Icon } = planLook(planName);
    return (
      <LinearGradient colors={gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.icon, box]}>
        <Icon size={glyph} color="#FFFFFF" fill="#FFFFFF" />
      </LinearGradient>
    );
  }
  if (itemType === 'crush') {
    return (
      <View style={[styles.icon, box, { backgroundColor: colors.crushSoft }]}>
        <Star size={glyph} color={colors.crushText} fill={colors.crushText} />
      </View>
    );
  }
  return (
    <View style={[styles.icon, box, { backgroundColor: colors.amberSoft }]}>
      <Zap size={glyph} color={colors.amber} fill={colors.amber} />
    </View>
  );
}

const GROUP_ICONS: Record<PaymentMethodGroup, typeof Wallet> = {
  qris: QrCode,
  ewallet: Wallet,
  va: Landmark,
  card: CreditCard,
  store: Store,
};

/** A payment method's logo, or an icon for its group when it has none. */
export function MethodMark({ group, iconUrl, large }: { group: PaymentMethodGroup; iconUrl?: string | null; large?: boolean }) {
  const { colors } = useTheme();
  const size = large ? styles.markLarge : styles.mark;
  if (iconUrl) {
    return (
      <View style={[styles.markBox, size, { backgroundColor: colors.white }]}>
        <Image source={{ uri: iconUrl }} style={styles.markImage} resizeMode="contain" accessibilityIgnoresInvertColors />
      </View>
    );
  }
  const Icon = GROUP_ICONS[group];
  return (
    <View style={[styles.markBox, size, { backgroundColor: colors.surface2 }]}>
      <Icon size={large ? 20 : 17} color={colors.text} strokeWidth={2.2} />
    </View>
  );
}

/** A value to type into another app (a virtual account number, an amount), with Copy. */
export function CopyBox({ label, value, copyValue }: { label: string; value: string; copyValue: string }) {
  const { colors } = useTheme();
  const showToast = useToastStore((s) => s.showToast);
  const copy = async () => {
    await Clipboard.setStringAsync(copyValue);
    showToast(`${label} copied`, 'success');
  };
  return (
    <View style={[styles.copyBox, { backgroundColor: colors.background, borderColor: colors.border }]}>
      <View style={styles.kv}>
        <Text style={[styles.label, { color: colors.textSecondary }]}>{label}</Text>
        <Text style={[styles.big, { color: colors.text }]} selectable numberOfLines={1} adjustsFontSizeToFit>
          {value}
        </Text>
      </View>
      <TouchableOpacity
        style={[styles.copy, { backgroundColor: colors.surface2, borderColor: colors.border }]}
        onPress={copy}
        accessibilityRole="button"
        accessibilityLabel={`Copy ${label.toLowerCase()}`}
      >
        <Copy size={15} color={colors.text} strokeWidth={2.4} />
        <Text style={[styles.copyText, { color: colors.text }]}>Copy</Text>
      </TouchableOpacity>
    </View>
  );
}

/** Time left until a deadline, ticking each second. onEnd runs once it reaches zero. */
export function Countdown({ until, onEnd }: { until: string; onEnd?: () => void }) {
  const { colors } = useTheme();
  const end = new Date(until).getTime();
  const [now, setNow] = useState(() => Date.now());
  const left = end - now;
  const ended = left <= 0;
  const onEndRef = useRef(onEnd);
  onEndRef.current = onEnd;

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (ended) onEndRef.current?.();
  }, [ended]);

  return (
    <View style={[styles.timer, { backgroundColor: colors.amberSoft }]} accessibilityRole="timer" accessibilityLabel={`Time left to pay: ${formatCountdown(left)}`}>
      <Clock size={14} color={colors.amber} strokeWidth={2.6} />
      <Text style={[styles.timerText, { color: colors.amber }]}>{formatCountdown(left)}</Text>
    </View>
  );
}

/** "Waiting for your payment", with a spinner: the page updates on its own. */
export function Waiting({ text, style }: { text: string; style?: StyleProp<ViewStyle> }) {
  const { colors } = useTheme();
  return (
    <View
      style={[styles.watch, { backgroundColor: colors.surface, borderColor: colors.border }, style]}
      accessibilityRole="summary"
      accessibilityLiveRegion="polite"
    >
      <ActivityIndicator size="small" color={colors.text} />
      <Text style={[styles.watchText, { color: colors.textSecondary }]}>{text}</Text>
    </View>
  );
}

export const paymentStyles = StyleSheet.create({
  card: { borderRadius: radius.section, borderWidth: 1 },
  label: { ...font('bold', 12, 16), letterSpacing: 1, textTransform: 'uppercase' },
  sub: { ...font('medium', 12, 16) },
  fine: { ...font('regular', 12, 17), textAlign: 'center' },
  money: { fontVariant: ['tabular-nums'] },
});

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingTop: 14, paddingBottom: 6 },
  back: { width: 40, height: 40, borderRadius: radius.pill, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  topText: { flex: 1 },
  topTitle: { ...font('extrabold', 22, 28), letterSpacing: -0.3 },
  sub: paymentStyles.sub,
  chip: { height: 24, paddingHorizontal: 9, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', alignSelf: 'flex-end' },
  chipText: { ...font('extrabold', 12) },
  icon: { alignItems: 'center', justifyContent: 'center' },
  markBox: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  mark: { width: 40, height: 28, borderRadius: 7 },
  markLarge: { width: 48, height: 34, borderRadius: 8 },
  markImage: { width: '82%', height: '76%' },
  copyBox: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, paddingLeft: 16, paddingRight: 14, borderRadius: 18, borderWidth: 1 },
  kv: { flex: 1, minWidth: 0, gap: 2 },
  label: paymentStyles.label,
  big: { ...font('extrabold', 21, 28), letterSpacing: 1, fontVariant: ['tabular-nums'] },
  copy: { height: 34, paddingHorizontal: 12, borderRadius: radius.pill, borderWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 6 },
  copyText: { ...font('bold', 13) },
  timer: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 30, paddingHorizontal: 12, borderRadius: radius.pill },
  timerText: { ...font('extrabold', 13), fontVariant: ['tabular-nums'] },
  watch: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 16, borderWidth: 1 },
  watchText: { ...font('medium', 13, 18), flex: 1 },
});
