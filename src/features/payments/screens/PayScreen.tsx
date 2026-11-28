import React, { useEffect, useMemo, useRef } from 'react';
import { ActivityIndicator, Image, Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { ExternalLink, Smartphone } from 'lucide-react-native';

import { ScreenLayout } from '../../../shared/components/layout/ScreenLayout';
import { Button } from '../../../shared/components/ui/Button';
import { useTheme } from '../../../shared/hooks/useTheme';
import { font } from '../../../shared/theme/theme';
import { useOrder } from '../../../services/api/payments';
import { Order } from '../../../shared/types/payment';
import { bankName, groupDigits, howToPay, PayView, payView } from '../checkout';
import { dayMonthTime, formatMoney, methodLabel, productTitle } from '../format';
import { onPhone, openPaymentPage } from '../device';
import { leavePayment } from '../navigation';
import { CopyBox, Countdown, MethodMark, PayTopBar, Waiting, paymentStyles } from '../components/PaymentParts';

/** How to pay a pending web order, checked until it is paid, fails or expires. */
export default function PayScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const orderId: string = route.params?.orderId ?? '';
  const { colors } = useTheme();
  const { data: order, refetch, error } = useOrder(orderId);
  const view = useMemo(() => (order ? payView(order, onPhone()) : null), [order]);

  const settled = !!order && (order.status !== 'pending' || !view);
  useEffect(() => {
    if (settled) navigation.replace('PaymentResult', { orderId });
  }, [settled, navigation, orderId]);

  if (error) {
    return (
      <ScreenLayout>
        <PayTopBar title="Pay" onBack={() => leavePayment(navigation)} />
        <Text style={[styles.problem, { color: colors.textSecondary }]}>We couldn’t find this order.</Text>
      </ScreenLayout>
    );
  }
  if (!order || !view || settled) {
    return (
      <ScreenLayout>
        <ActivityIndicator style={styles.loading} color={colors.primary} />
      </ScreenLayout>
    );
  }

  const paid = () => navigation.replace('PaymentResult', { orderId });

  if (view.kind === 'redirect') return <RedirectView order={order} url={view.url} />;

  const wallet = methodLabel(order.method);
  const title = {
    qr: 'Scan to pay',
    wallet_qr: `Pay with ${wallet}`,
    wallet: `Pay with ${wallet}`,
    va: `Transfer to ${view.kind === 'va' ? bankName(view.bank) : ''}`,
    bill: 'Pay with Mandiri',
  }[view.kind];

  return (
    <ScreenLayout>
      <PayTopBar title={title} sub={order.number} onBack={() => leavePayment(navigation)} />
      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <AmountCard order={order} view={view} onExpired={() => refetch()} />
        <PayBody order={order} view={view} wallet={wallet} />
      </ScrollView>
      {(view.kind === 'qr' || view.kind === 'wallet_qr') && (
        <View style={styles.dock}>
          <Button title="I've paid" variant="secondary" onPress={paid} style={styles.bigButton} textStyle={styles.bigButtonText} />
        </View>
      )}
      {view.kind === 'wallet' && (
        <View style={styles.dock}>
          <Button
            title={`Open ${wallet}`}
            onPress={() => openPaymentPage(view.deeplink)}
            icon={<ExternalLink size={18} color={colors.white} strokeWidth={2.4} />}
            style={styles.bigButton}
            textStyle={styles.bigButtonTextIcon}
          />
        </View>
      )}
    </ScreenLayout>
  );
}

function AmountCard({ order, view, onExpired }: { order: Order; view: PayView; onExpired: () => void }) {
  const { colors } = useTheme();
  const bank = view.kind === 'va' || view.kind === 'bill';
  return (
    <View style={[paymentStyles.card, styles.amount, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      {bank && <MethodMark group="va" large />}
      {(view.kind === 'wallet' || view.kind === 'wallet_qr') && <MethodMark group="ewallet" large />}
      <View style={styles.what}>
        {view.kind === 'va' && order.expires_at ? (
          <>
            <Text style={[paymentStyles.sub, { color: colors.textSecondary }]}>Pay within</Text>
            <Text style={[styles.deadline, { color: colors.text }]}>{dayMonthTime(order.expires_at)}</Text>
          </>
        ) : (
          <>
            <Text style={[paymentStyles.sub, { color: colors.textSecondary }]}>{productTitle(order.product)}</Text>
            <Text style={[styles.amountText, paymentStyles.money, { color: colors.text }]}>{formatMoney(order.amount, order.currency)}</Text>
          </>
        )}
      </View>
      {!!order.expires_at && <Countdown until={order.expires_at} onEnd={onExpired} />}
    </View>
  );
}

function PayBody({ order, view, wallet }: { order: Order; view: Exclude<PayView, { kind: 'redirect' }>; wallet: string }) {
  const { colors } = useTheme();
  const amount = formatMoney(order.amount, order.currency);

  switch (view.kind) {
    case 'qr':
    case 'wallet_qr':
      return (
        <>
          <View style={styles.qrWrap}>
            <Image source={{ uri: view.image }} style={styles.qr} accessibilityLabel="Payment QR code" />
          </View>
          {view.kind === 'qr' ? (
            <Text style={[styles.centerNote, { color: colors.textSecondary }]}>
              Scan with any bank or e-wallet app.{'\n'}Paying from this phone?{' '}
              <Text style={[styles.inlineLink, { color: colors.text }]} onPress={() => Linking.openURL(view.image)} accessibilityRole="link">
                Save the QR
              </Text>{' '}
              and open it in your app.
            </Text>
          ) : (
            <Text style={[styles.centerNote, { color: colors.textSecondary }]}>
              Open {wallet} on your phone, tap Pay and scan this code.
            </Text>
          )}
          <Waiting text={view.kind === 'qr' ? 'Waiting for your payment. This page updates on its own.' : `Waiting for ${wallet} to confirm`} />
        </>
      );
    case 'wallet':
      return (
        <>
          <View style={styles.walletHero}>
            <View style={[styles.walletIcon, { backgroundColor: colors.surface2 }]}>
              <Smartphone size={34} color={colors.text} strokeWidth={2} />
            </View>
            <Text style={[styles.heroTitle, { color: colors.text }]}>Finish in the {wallet} app</Text>
            <Text style={[styles.centerNote, { color: colors.textSecondary }]}>
              We’ll open {wallet} with the amount filled in. Come back here after paying.
            </Text>
          </View>
          <Waiting text={`Waiting for ${wallet} to confirm`} />
        </>
      );
    case 'va':
    case 'bill': {
      const how = howToPay(view);
      return (
        <>
          {view.kind === 'va' ? (
            <>
              <CopyBox label="Virtual account number" value={groupDigits(view.number)} copyValue={view.number} />
              <CopyBox label="Exact amount" value={amount} copyValue={String(Math.round(order.amount))} />
            </>
          ) : (
            <>
              <CopyBox label="Company code" value={view.billerCode} copyValue={view.billerCode} />
              <CopyBox label="Bill key" value={groupDigits(view.billKey)} copyValue={view.billKey} />
              <CopyBox label="Exact amount" value={amount} copyValue={String(Math.round(order.amount))} />
            </>
          )}
          <View style={[paymentStyles.card, styles.howto, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.h3, { color: colors.text }]} accessibilityRole="header">{how.title}</Text>
            {how.steps.map((step, i) => (
              <View key={i} style={styles.step}>
                <View style={[styles.stepNo, { backgroundColor: colors.surface2 }]}>
                  <Text style={[styles.stepNoText, { color: colors.text }]}>{i + 1}</Text>
                </View>
                <Text style={[styles.stepText, { color: colors.text }]}>{step}</Text>
              </View>
            ))}
          </View>
          <Waiting text={view.kind === 'va' ? 'Waiting for your transfer' : 'Waiting for your payment'} />
        </>
      );
    }
  }
}

/** Cards are paid on the provider's page: go there at once, with a button in case nothing happened. */
function RedirectView({ order, url }: { order: Order; url: string }) {
  const { colors } = useTheme();
  const opened = useRef(false);
  useEffect(() => {
    if (opened.current) return;
    opened.current = true;
    openPaymentPage(url);
  }, [url]);

  return (
    <ScreenLayout>
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[styles.heroTitle, styles.redirectTitle, { color: colors.text }]}>Taking you to the payment page</Text>
        <Text style={[styles.centerNote, { color: colors.textSecondary }]}>
          You’ll enter your card on Midtrans’ secure page. Swipee never sees your card number.
        </Text>
        <View style={[paymentStyles.card, styles.redirectCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.redirectProduct, { color: colors.text }]}>{productTitle(order.product)}</Text>
          <Text style={[styles.redirectProduct, paymentStyles.money, { color: colors.textSecondary }]}>
            {formatMoney(order.amount, order.currency)}
          </Text>
        </View>
      </View>
      <View style={styles.dock}>
        <Text style={[paymentStyles.fine, { color: colors.textSecondary }]}>Nothing happening?</Text>
        <Button
          title="Open the payment page"
          variant="secondary"
          onPress={() => openPaymentPage(url)}
          icon={<ExternalLink size={18} color={colors.text} strokeWidth={2.4} />}
          style={styles.bigButton}
          textStyle={styles.bigButtonTextIcon}
        />
      </View>
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  loading: { marginTop: 80 },
  problem: { ...font('medium', 15, 22), textAlign: 'center', marginTop: 40, paddingHorizontal: 24 },
  body: { paddingHorizontal: 16, paddingTop: 6, paddingBottom: 24, gap: 14 },
  amount: { padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12 },
  what: { flex: 1, gap: 2 },
  amountText: { ...font('extrabold', 20, 26) },
  deadline: { ...font('extrabold', 16, 22) },
  qrWrap: { alignSelf: 'center', padding: 14, borderRadius: 22, backgroundColor: '#FFFFFF' },
  qr: { width: 220, height: 220 },
  centerNote: { ...font('medium', 14, 20), textAlign: 'center' },
  inlineLink: { ...font('bold', 14, 20), textDecorationLine: 'underline' },
  walletHero: { alignItems: 'center', gap: 14, paddingVertical: 36, paddingHorizontal: 12 },
  walletIcon: { width: 72, height: 72, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  heroTitle: { ...font('extrabold', 18, 24), textAlign: 'center' },
  howto: { paddingVertical: 14, paddingHorizontal: 16, gap: 12 },
  h3: { ...font('extrabold', 15, 20) },
  step: { flexDirection: 'row', gap: 10 },
  stepNo: { width: 22, height: 22, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  stepNoText: { ...font('extrabold', 12) },
  stepText: { ...font('medium', 13, 19), flex: 1 },
  dock: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 18, gap: 10 },
  bigButton: { height: 54 },
  bigButtonText: { ...font('extrabold', 16) },
  bigButtonTextIcon: { ...font('extrabold', 16), marginLeft: 8 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, paddingHorizontal: 28 },
  redirectTitle: { fontSize: 20, marginTop: 6 },
  redirectCard: { marginTop: 8, paddingVertical: 12, paddingHorizontal: 16, flexDirection: 'row', gap: 12, borderRadius: 16 },
  redirectProduct: { ...font('bold', 14) },
});
