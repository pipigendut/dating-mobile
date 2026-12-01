import React, { useEffect, useState } from 'react';
import { ActivityIndicator, AccessibilityInfo, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { CircleAlert, Lock } from 'lucide-react-native';

import { ScreenLayout } from '../../../shared/components/layout/ScreenLayout';
import { Button } from '../../../shared/components/ui/Button';
import { useTheme } from '../../../shared/hooks/useTheme';
import { font, radius } from '../../../shared/theme/theme';
import { useProduct } from '../../../services/api/monetization';
import { purchaseRule, useCreateOrder, usePaymentMethods, useQuote } from '../../../services/api/payments';
import { apiMessage } from '../../../services/api/event';
import { PaymentMethod } from '../../../shared/types/payment';
import { GROUP_HINTS, methodSections } from '../checkout';
import { durationText, formatMoney, fullDate, productTitle } from '../format';
import { purchaseRuleText } from '../subscription';
import { MethodMark, PayTopBar, ProductIcon, paymentStyles } from '../components/PaymentParts';
import { leavePayment } from '../navigation';

/** Choose how to pay for a product on the web, then order it. */
export default function CheckoutScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const code: string = route.params?.product ?? '';
  const { colors } = useTheme();
  const { data: offer, isLoading: productLoading } = useProduct(code);
  const { data: methods, isLoading: methodsLoading, error: methodsError, refetch } = usePaymentMethods(code);
  const { data: quote, isLoading: quoteLoading, error: quoteError, refetch: refetchQuote } = useQuote(code);
  const createOrder = useCreateOrder();
  const [selected, setSelected] = useState<string>();
  const [failure, setFailure] = useState<string | null>(null);

  const webMethods = (methods ?? []).filter((m) => m.group !== 'store');
  const sections = methodSections(webMethods);
  const method = webMethods.find((m) => m.code === selected);

  useEffect(() => {
    if (!selected && webMethods.length > 0) setSelected(webMethods[0].code);
  }, [selected, webMethods]);

  // The credit covers the whole upgrade: nothing to pay, no method.
  const free = !!quote && quote.pay === 0 && quote.kind === 'upgrade';
  const rule = purchaseRule(quoteError);

  const pay = () => {
    if (!method && !free) return;
    setFailure(null);
    createOrder.mutate(
      { product: code, method: free ? undefined : method?.code },
      {
        onSuccess: (order) =>
          order.status === 'paid'
            ? navigation.replace('PaymentResult', { orderId: order.id })
            : navigation.replace('Pay', { orderId: order.id }),
        onError: (err) => {
          const r = purchaseRule(err);
          const message = r
            ? purchaseRuleText(r)
            : apiMessage(err, free ? "Couldn't switch your plan. Please try again." : `${method?.name} isn't responding right now. Try again, or pick another way to pay.`);
          setFailure(message);
          AccessibilityInfo.announceForAccessibility(message);
        },
      },
    );
  };

  const product = offer?.product;
  const title = product ? productTitle({ ...product, plan_name: offer?.plan?.name }) : '';
  const price = product ? formatMoney(product.price, product.currency) : '';
  const total = quote && product ? formatMoney(quote.pay, product.currency) : price;
  const blocked = !!rule;

  const body = () => {
    if (productLoading || methodsLoading || quoteLoading) return <ActivityIndicator style={styles.loading} color={colors.primary} />;
    if (!product) return <Text style={[styles.note, { color: colors.textSecondary }]}>This isn’t for sale any more.</Text>;
    if (blocked) return null;
    if (quoteError) {
      return (
        <View style={styles.noteBox}>
          <Text style={[styles.note, { color: colors.textSecondary }]}>{apiMessage(quoteError, "Couldn't work out the price.")}</Text>
          <Button title="Try again" variant="secondary" onPress={() => refetchQuote()} />
        </View>
      );
    }
    if (free) {
      return (
        <Text style={[styles.note, { color: colors.textSecondary }]}>
          Nothing to pay: what is left of your {quote?.current_plan} pass covers it.
        </Text>
      );
    }
    if (methodsError) {
      return (
        <View style={styles.noteBox}>
          <Text style={[styles.note, { color: colors.textSecondary }]}>
            {apiMessage(methodsError, "Couldn't load the ways to pay.")}
          </Text>
          <Button title="Try again" variant="secondary" onPress={() => refetch()} />
        </View>
      );
    }
    if (sections.length === 0) {
      return <Text style={[styles.note, { color: colors.textSecondary }]}>There’s no way to pay for this right now. Please try later.</Text>;
    }
    return (
      <View accessibilityRole="radiogroup" accessibilityLabel="Payment method">
        {sections.map((section, i) => (
          <View key={section.group}>
            <Text style={[paymentStyles.label, styles.groupLabel, i > 0 && styles.groupGap, { color: colors.textSecondary }]}>
              {section.title}
            </Text>
            <View style={[styles.group, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              {section.methods.map((m, j) => (
                <MethodRow
                  key={m.code}
                  method={m}
                  hint={GROUP_HINTS[m.group]}
                  checked={m.code === selected}
                  divided={j > 0 && section.methods[j - 1].code !== selected && m.code !== selected}
                  onPress={() => {
                    setSelected(m.code);
                    setFailure(null);
                  }}
                />
              ))}
            </View>
          </View>
        ))}
      </View>
    );
  };

  return (
    <ScreenLayout>
      <PayTopBar title="Checkout" onBack={() => leavePayment(navigation)} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {product && (
          <View style={[paymentStyles.card, styles.summary, { backgroundColor: colors.surface, borderColor: colors.border }]} accessibilityLabel="Your order">
            <View style={styles.summaryRow}>
              <ProductIcon kind={product.kind} planName={offer?.plan?.name} itemType={product.item_type} />
              <View style={styles.summaryText}>
                <Text style={[styles.name, { color: colors.text }]}>{title}</Text>
                {product.kind === 'subscription' && !!product.days && (
                  <Text style={[paymentStyles.sub, { color: colors.textSecondary }]}>
                    {durationText(product.days)}, paid once. It doesn’t renew.
                  </Text>
                )}
              </View>
              <Text style={[styles.price, paymentStyles.money, { color: colors.text }]}>{price}</Text>
            </View>
            <View style={[styles.divider, { backgroundColor: colors.border }]} />
            {!!quote && quote.credit > 0 && (
              <View style={styles.line}>
                <Text style={[styles.lineText, styles.lineGrow, { color: colors.textSecondary }]}>
                  What’s left of your {quote.current_plan} pass
                </Text>
                <Text style={[styles.lineText, paymentStyles.money, { color: colors.success }]}>
                  − {formatMoney(Math.min(quote.credit, quote.price), product.currency)}
                </Text>
              </View>
            )}
            <View style={styles.line}>
              <Text style={[styles.lineText, { color: colors.textSecondary }]}>Total</Text>
              <Text style={[styles.lineTotal, paymentStyles.money, { color: colors.text }]}>{total}</Text>
            </View>
            {!!quote && quote.kind !== 'new' && !!quote.until && (
              <Text style={[paymentStyles.sub, styles.terms, { color: colors.textSecondary }]} accessibilityLabel="What you get">
                {quoteTerms(quote, product.days ?? 0)}
              </Text>
            )}
          </View>
        )}

        {blocked && (
          <View style={[styles.alert, { backgroundColor: colors.surface2 }]} accessibilityRole="alert">
            <CircleAlert size={18} color={colors.textSecondary} strokeWidth={2.4} />
            <Text style={[styles.alertText, { color: colors.text }]}>{purchaseRuleText(rule!)}</Text>
          </View>
        )}

        {failure && (
          <View style={[styles.alert, { backgroundColor: colors.primarySoft }]} accessibilityRole="alert">
            <CircleAlert size={18} color={colors.primaryText} strokeWidth={2.4} />
            <Text style={[styles.alertText, { color: colors.primaryText }]}>{failure}</Text>
          </View>
        )}

        {body()}
      </ScrollView>

      {product && !blocked && quote && (method || free) && (
        <View style={[styles.dock, { backgroundColor: colors.background, borderTopColor: colors.border }]}>
          <Button
            title={failure ? 'Try again' : free ? `Switch to ${offer?.plan?.name ?? 'this plan'}` : `Pay ${total}`}
            onPress={pay}
            loading={createOrder.isPending}
            style={styles.bigButton}
            textStyle={styles.bigButtonText}
          />
          <View style={[styles.secure, free && styles.hidden]}>
            <Lock size={12} color={colors.textSecondary} strokeWidth={2.4} />
            <Text style={[paymentStyles.fine, { color: colors.textSecondary }]}>Secure payment by Midtrans</Text>
          </View>
        </View>
      )}
    </ScreenLayout>
  );
}

/** What buying gets, in words: when the plan then ends, and how its days come about. */
function quoteTerms(quote: NonNullable<ReturnType<typeof useQuote>['data']>, productDays: number): string {
  const until = fullDate(quote.until!);
  if (quote.kind === 'extend') return `Added after your ${quote.current_plan} ends. It then runs until ${until}.`;
  if (quote.converted) {
    return `What’s left of your ${quote.current_plan} pass is worth the whole price, so it becomes ${quote.days} days of this plan. Starts now, until ${until}.`;
  }
  if (quote.days > productDays) {
    return `Starts now, until ${until}: ${durationText(productDays)}, plus ${quote.days - productDays} days for what’s left of your ${quote.current_plan}.`;
  }
  return `Starts now and replaces your ${quote.current_plan}, until ${until}.`;
}

function MethodRow({ method, hint, checked, divided, onPress }: {
  method: PaymentMethod;
  hint?: string;
  checked: boolean;
  divided: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <TouchableOpacity
      style={[
        styles.row,
        divided && { borderTopWidth: 1, borderTopColor: colors.border, borderRadius: 0 },
        checked && { backgroundColor: colors.primarySoft, borderColor: colors.primary },
      ]}
      onPress={onPress}
      activeOpacity={0.8}
      accessibilityRole="radio"
      accessibilityState={{ checked }}
      accessibilityLabel={hint ? `${method.name}, ${hint}` : method.name}
    >
      <MethodMark group={method.group} iconUrl={method.icon_url} />
      <View style={styles.rowText}>
        <Text style={[styles.name, { color: colors.text }]}>{method.name}</Text>
        {!!hint && <Text style={[paymentStyles.sub, { color: colors.textSecondary }]}>{hint}</Text>}
      </View>
      <View style={[styles.radio, { borderColor: checked ? colors.primary : colors.textSecondary }, checked && styles.radioOn]} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 24, gap: 14 },
  loading: { marginTop: 40 },
  noteBox: { gap: 14, paddingTop: 12 },
  note: { ...font('medium', 15, 22), textAlign: 'center', paddingTop: 12 },
  summary: { padding: 16, gap: 10 },
  summaryRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  summaryText: { flex: 1, gap: 1 },
  name: { ...font('bold', 15, 20) },
  price: { ...font('extrabold', 16) },
  divider: { height: 1 },
  line: { flexDirection: 'row', justifyContent: 'space-between' },
  lineText: { ...font('medium', 14) },
  lineTotal: { ...font('extrabold', 14) },
  lineGrow: { flex: 1, paddingRight: 10 },
  terms: { marginTop: 2 },
  hidden: { display: 'none' },
  alert: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 16 },
  alertText: { ...font('semibold', 13, 19), flex: 1 },
  groupLabel: { marginHorizontal: 4, marginTop: 6, marginBottom: 8 },
  groupGap: { marginTop: 16 },
  group: { padding: 4, borderRadius: 20, borderWidth: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, borderRadius: 14, borderWidth: 1.5, borderColor: 'transparent' },
  rowText: { flex: 1, gap: 1 },
  radio: { width: 20, height: 20, borderRadius: radius.pill, borderWidth: 2 },
  radioOn: { borderWidth: 6 },
  dock: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: 14, gap: 10, borderTopWidth: 1 },
  bigButton: { height: 54 },
  bigButtonText: { ...font('extrabold', 16) },
  secure: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
});
