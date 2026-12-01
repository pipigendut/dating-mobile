import React from 'react';
import { ActivityIndicator, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Check, CircleX, Coins, Crown, Eye, Globe, Heart, Hourglass, RotateCcw, ShieldOff, Star, Zap } from 'lucide-react-native';

import { ScreenLayout } from '../../../shared/components/layout/ScreenLayout';
import { Button } from '../../../shared/components/ui/Button';
import { useTheme } from '../../../shared/hooks/useTheme';
import { font, radius } from '../../../shared/theme/theme';
import { useOrder } from '../../../services/api/payments';
import { usePlans } from '../../../services/api/monetization';
import { useUserStore } from '../../../store/useUserStore';
import { Order } from '../../../shared/types/payment';
import { dayMonthTime, formatMoney, fullDate, methodLabel, productTitle } from '../format';
import { planLook } from '../planLook';
import { ProductIcon, StatusChip, paymentStyles } from '../components/PaymentParts';

const FEATURE_ICONS: Record<string, typeof Heart> = { Heart, Eye, Star, Zap, Globe, ShieldOff, Check, Crown, Coins, RotateCcw };

/** Store purchases are retried in the store, not with a web order. */
const STORE_METHODS = new Set(['app_store', 'play_store']);

/**
 * How an order ended, or that it is still being paid. Midtrans sends the
 * user back here (/payments/<order>), so it also opens from a link.
 */
export default function PaymentResultScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const orderId: string = route.params?.orderId ?? '';
  const { colors } = useTheme();
  const { data: order, error } = useOrder(orderId);

  const home = () => navigation.navigate('Main');

  if (!order) {
    return (
      <ScreenLayout>
        <View style={styles.mid}>
          {error ? (
            <Text style={[styles.p, { color: colors.textSecondary }]}>We couldn’t find this order.</Text>
          ) : (
            <ActivityIndicator color={colors.primary} />
          )}
        </View>
        {!!error && (
          <View style={styles.foot}>
            <Button title="Back to Swipee" variant="secondary" onPress={home} style={styles.bigButton} />
          </View>
        )}
      </ScreenLayout>
    );
  }

  const canRetry = Platform.OS === 'web' && !STORE_METHODS.has(order.method);
  const retry = () => navigation.replace('Checkout', { product: order.product.code });

  return (
    <ScreenLayout>
      {order.status === 'paid' && (
        <LinearGradient
          colors={[colors.primarySoft, colors.background]}
          style={styles.glow}
          pointerEvents="none"
        />
      )}
      <View style={styles.top}>
        <Text style={[styles.brand, { color: colors.text }]}>swipee</Text>
        <StatusChip status={order.status} />
      </View>
      <ScrollView contentContainerStyle={styles.mid} showsVerticalScrollIndicator={false}>
        {order.status === 'paid' ? <Paid order={order} /> : <NotPaid order={order} />}
      </ScrollView>
      <View style={styles.foot}>
        {order.status === 'pending' && !!order.checkout && (
          <Button title="Show how to pay" variant="secondary" onPress={() => navigation.replace('Pay', { orderId })} style={styles.bigButton} />
        )}
        {(order.status === 'failed' || order.status === 'expired' || order.status === 'canceled') && canRetry && (
          <Button
            title={order.status === 'failed' ? 'Try another way to pay' : 'Try again'}
            onPress={retry}
            style={styles.bigButton}
          />
        )}
        {order.status === 'paid' ? <PaidAction order={order} /> : (
          <Button title="Back to Swipee" variant="ghost" onPress={home} style={styles.bigButton} />
        )}
      </View>
    </ScreenLayout>
  );
}

const NOT_PAID: Record<Exclude<Order['status'], 'paid'>, { title: string; text: string }> = {
  pending: {
    title: 'Waiting for your payment',
    text: "Banks can take a minute to tell us. This page checks on its own, and you can close it: we'll add it to your account once it's in.",
  },
  failed: { title: "Payment didn't go through", text: 'No money was taken.' },
  expired: { title: 'This payment expired', text: 'The time to pay ran out, so nothing was charged. Start again whenever you like.' },
  canceled: { title: 'This payment was canceled', text: 'Nothing was charged. Start again whenever you like.' },
  refunded: { title: 'This purchase was refunded', text: 'The store refunded it, so what it gave was removed.' },
};

function NotPaid({ order }: { order: Order }) {
  const { colors } = useTheme();
  const copy = NOT_PAID[order.status as keyof typeof NOT_PAID];
  const text = order.status === 'failed' && order.failure_reason ? `${order.failure_reason} No money was taken.` : copy.text;

  return (
    <>
      {order.status === 'pending' ? (
        <View style={styles.disc}>
          <ActivityIndicator size="large" color={colors.amber} />
        </View>
      ) : (
        <View style={[styles.disc, { backgroundColor: order.status === 'failed' ? colors.primarySoft : colors.surface2 }]}>
          {order.status === 'failed' ? (
            <CircleX size={40} color={colors.primaryText} strokeWidth={2.2} />
          ) : (
            <Hourglass size={36} color={colors.textSecondary} strokeWidth={2.2} />
          )}
        </View>
      )}
      <Text style={[styles.h1, { color: colors.text }]} accessibilityRole="header">{copy.title}</Text>
      <Text style={[styles.p, { color: colors.textSecondary }]}>{text}</Text>
      <View style={[paymentStyles.card, styles.receipt, { backgroundColor: colors.surface, borderColor: colors.border }]} accessibilityLabel="Order">
        <ReceiptLine label={productTitle(order.product)} value={formatMoney(order.amount, order.currency)} />
        <ReceiptLine label={order.status === 'pending' ? 'Paying with' : 'Paid with'} value={methodLabel(order.method)} />
        {order.status === 'pending' && !!order.expires_at && <ReceiptLine label="Pay before" value={dayMonthTime(order.expires_at)} />}
        <ReceiptLine label="Order" value={order.number} />
      </View>
    </>
  );
}

function ReceiptLine({ label, value }: { label: string; value: string }) {
  const { colors } = useTheme();
  return (
    <View style={styles.ln}>
      <Text style={[styles.lnLabel, { color: colors.textSecondary }]}>{label}</Text>
      <Text style={[styles.lnValue, paymentStyles.money, { color: colors.text }]}>{value}</Text>
    </View>
  );
}

function usePlanFeatures(order: Order) {
  const { data: plans } = usePlans();
  if (order.product.kind !== 'subscription') return [];
  return plans?.find((p) => p.name === order.product.plan_name)?.features ?? [];
}

function Paid({ order }: { order: Order }) {
  const { colors } = useTheme();
  const subscription = useUserStore((s) => s.userData.subscription);
  const features = usePlanFeatures(order);
  const p = order.product;
  const isPlan = p.kind === 'subscription';
  const until = isPlan && subscription?.isActive && subscription.planName === p.plan_name ? subscription.expiredAt : undefined;

  const title = isPlan ? `You're on ${p.plan_name ?? p.name}` : `${productTitle(p)} added`;
  const text = isPlan
    ? until ? `Until ${fullDate(until)}. Enjoy it.` : 'Enjoy it.'
    : p.item_type === 'crush'
      ? "Send one to someone you'd like to stand out to."
      : 'Use one from Discover any time.';

  return (
    <>
      {isPlan ? (
        <LinearGradient colors={planLook(p.plan_name).gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.disc}>
          <Check size={42} color="#FFFFFF" strokeWidth={3} />
        </LinearGradient>
      ) : (
        <ProductIcon kind={p.kind} itemType={p.item_type} size={88} />
      )}
      <Text style={[styles.h1, { color: colors.text }]} accessibilityRole="header">{title}</Text>
      <Text style={[styles.p, { color: colors.textSecondary }]}>{text}</Text>
      {features.length > 0 && (
        <View style={[paymentStyles.card, styles.got, { backgroundColor: colors.surface, borderColor: colors.border }]} accessibilityLabel="What you got">
          {features.map((f, i) => {
            const Icon = FEATURE_ICONS[f.icon] ?? Check;
            return (
              <View key={f.feature_key} style={[styles.gotRow, i > 0 && { borderTopWidth: 1, borderTopColor: colors.border }]}>
                <View style={[styles.gotIcon, { backgroundColor: colors.primarySoft }]}>
                  <Icon size={17} color={colors.primaryText} strokeWidth={2.4} />
                </View>
                <Text style={[styles.gotText, { color: colors.text }]}>{f.display_title}</Text>
              </View>
            );
          })}
        </View>
      )}
      <Text style={[paymentStyles.fine, styles.receiptNote, { color: colors.textSecondary }]}>
        Receipt {order.number} · paid with {methodLabel(order.method)}
      </Text>
    </>
  );
}

function PaidAction({ order }: { order: Order }) {
  const navigation = useNavigation<any>();
  const features = usePlanFeatures(order);
  if (features.some((f) => f.feature_key === 'see_likes')) {
    return <Button title="See who likes you" onPress={() => navigation.navigate('Main', { screen: 'Likes' })} style={styles.bigButton} />;
  }
  return <Button title="Back to Swipee" onPress={() => navigation.navigate('Main')} style={styles.bigButton} />;
}

const styles = StyleSheet.create({
  glow: { position: 'absolute', left: 0, right: 0, top: 0, height: '60%' },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingTop: 16 },
  brand: { ...font('extrabold', 18), letterSpacing: -0.3 },
  mid: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: 12, paddingHorizontal: 24, paddingVertical: 24 },
  disc: { width: 88, height: 88, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  h1: { ...font('extrabold', 26, 32), letterSpacing: -0.4, textAlign: 'center', marginTop: 6 },
  p: { ...font('regular', 15, 22), textAlign: 'center' },
  receipt: { alignSelf: 'stretch', marginTop: 10, paddingVertical: 14, paddingHorizontal: 16, gap: 9 },
  ln: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  lnLabel: { ...font('medium', 14), flexShrink: 1 },
  lnValue: { ...font('bold', 14), textAlign: 'right' },
  got: { alignSelf: 'stretch', padding: 6 },
  gotRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10 },
  gotIcon: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  gotText: { ...font('bold', 14), flex: 1 },
  receiptNote: { marginTop: 4 },
  foot: { paddingHorizontal: 20, paddingBottom: 18, gap: 10 },
  bigButton: { height: 54 },
});
