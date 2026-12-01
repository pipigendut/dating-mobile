import React, { useState } from 'react';
import { ActivityIndicator, Linking, Platform, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { ChevronRight, Crown } from 'lucide-react-native';

import { ScreenLayout } from '../../../shared/components/layout/ScreenLayout';
import { Button } from '../../../shared/components/ui/Button';
import { useTheme } from '../../../shared/hooks/useTheme';
import { font } from '../../../shared/theme/theme';
import { usePlans, useSubscriptionStatus } from '../../../services/api/monetization';
import { useQuote } from '../../../services/api/payments';
import { apiMessage } from '../../../services/api/event';
import { PlanOffer, Product, SubscriptionInfo } from '../../../shared/types/monetization';
import { SubscriptionModal } from '../../dashboard/components/SubscriptionModal';
import { durationText, formatMoney, fullDate, fullDateTime, plural } from '../format';
import { leavePayment } from '../navigation';
import { PayTopBar, ProductIcon, paymentStyles } from '../components/PaymentParts';
import { SubscriptionStatusPill } from '../components/SubscriptionStatus';
import {
  extendOptions,
  manageUrl,
  renewalText,
  renewsOn,
  sourceText,
  storeName,
  subscriptionNote,
  upgradeOptions,
} from '../subscription';

/**
 * The user's subscription: until when it runs, whether it renews, where it
 * came from, and what they can do (manage it in the store, extend or
 * upgrade it on the web). Opened from Settings.
 */
export default function SubscriptionScreen() {
  const navigation = useNavigation<any>();
  const { colors } = useTheme();
  const { data: status, isLoading, error, refetch, isRefetching } = useSubscriptionStatus();
  const { data: plans = [] } = usePlans();
  const [showPlans, setShowPlans] = useState(false);
  const sub = status?.subscription;

  const content = () => {
    if (isLoading) return <ActivityIndicator style={styles.loading} color={colors.primary} />;
    if (error) {
      return (
        <View style={styles.empty}>
          <Text style={[styles.emptyText, { color: colors.textSecondary }]}>{apiMessage(error, "Couldn't load your subscription.")}</Text>
          <Button title="Try again" variant="secondary" onPress={() => refetch()} />
        </View>
      );
    }
    if (!sub) {
      return (
        <View style={styles.empty}>
          <View style={[styles.emptyIcon, { backgroundColor: colors.surface2 }]}>
            <Crown size={32} color={colors.textSecondary} strokeWidth={2} />
          </View>
          <Text style={[styles.emptyTitle, { color: colors.text }]}>You’re on Free</Text>
          <Text style={[styles.emptyText, { color: colors.textSecondary }]}>Plus, Premium and Ultimate give you more likes, Boosts and who likes you.</Text>
          <Button title="See plans" onPress={() => setShowPlans(true)} />
        </View>
      );
    }
    return <Details sub={sub} plans={plans} onSeePlans={() => setShowPlans(true)} />;
  };

  return (
    <ScreenLayout>
      <PayTopBar title="Subscription" onBack={() => leavePayment(navigation)} />
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={colors.textSecondary} />}
      >
        {content()}
      </ScrollView>
      <SubscriptionModal isVisible={showPlans} onClose={() => setShowPlans(false)} />
    </ScreenLayout>
  );
}

function Details({ sub, plans, onSeePlans }: { sub: SubscriptionInfo; plans: PlanOffer[]; onSeePlans: () => void }) {
  const navigation = useNavigation<any>();
  const { colors } = useTheme();
  const web = Platform.OS === 'web';
  const checkout = (product: Product) => navigation.navigate('Checkout', { product: product.code });

  // On the web, a subscription that is not billed by a store (or whose store
  // renewal is off) can be extended; upgraded only when no store bills it.
  const extend = web && !sub.renews ? extendOptions(plans, sub) : [];
  const upgrade = web && !sub.store ? upgradeOptions(plans, sub) : [];

  const carried = sub.store ? sub.carried_days ?? 0 : 0;
  const rows: [string, string][] = [
    ['Started', fullDate(sub.started_at)],
    ...(sub.store
      ? ([
          [sub.renews ? 'Renews on' : 'Period ends', fullDate(renewsOn(sub))],
          ...(carried > 0
            ? ([
                ['Kept from your earlier plan', `+${plural(carried, 'day', 'days')}`],
                [sub.renews ? 'If you cancel, active until' : 'Active until', fullDate(sub.ends_at)],
              ] as [string, string][])
            : []),
        ] as [string, string][])
      : ([['Active until', fullDateTime(sub.ends_at)]] as [string, string][])),
    [sub.store ? 'Billed by' : 'From', sourceText(sub)],
    ['Renewal', renewalText(sub)],
  ];

  return (
    <>
      <View style={[paymentStyles.card, styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={styles.head}>
          <ProductIcon kind="subscription" planName={sub.plan_name} />
          <Text style={[styles.plan, { color: colors.text }]}>{sub.plan_name}</Text>
        </View>
        <SubscriptionStatusPill sub={sub} />
        <View style={styles.table}>
          {rows.map(([k, v]) => (
            <View key={k} style={styles.tableRow}>
              <Text style={[styles.key, { color: colors.textSecondary }]}>{k}</Text>
              <Text style={[styles.value, { color: colors.text }]}>{v}</Text>
            </View>
          ))}
        </View>
        {sub.store && (
          <Button
            title={sub.renews ? `Manage in ${storeName(sub.store)}` : `Turn renewal back on in ${storeName(sub.store)}`}
            variant="secondary"
            onPress={() => Linking.openURL(manageUrl(sub.store!, sub.product)).catch(() => undefined)}
          />
        )}
        <Text style={[styles.note, { color: colors.textSecondary }]}>{subscriptionNote(sub)}</Text>
      </View>

      {extend.length > 0 && (
        <Section title="Extend" hint={`Adds days after ${fullDate(sub.ends_at)}. Nothing you have is lost.`}>
          {extend.map((p, i) => (
            <OptionRow key={p.code} product={p} planName={sub.plan_name} first={i === 0} onPress={() => checkout(p)} />
          ))}
        </Section>
      )}

      {upgrade.length > 0 && (
        <Section
          title="Upgrade"
          hint={
            sub.source === 'paid'
              ? `Starts now. What’s left of your ${sub.plan_name} pass comes off the price; to the same length (${durationText(sub.period_days ?? 30)}).`
              : `Starts now. Your ${sub.plan_name} days left are added at their worth in the higher plan.`
          }
        >
          {upgrade.map(({ plan, product }, i) => (
            <OptionRow key={product.code} product={product} planName={plan.name} first={i === 0} quoted onPress={() => checkout(product)} />
          ))}
        </Section>
      )}

      {!web && !sub.renews && (
        <Button title="See plans" variant="secondary" onPress={onSeePlans} style={styles.plans} />
      )}
    </>
  );
}

function Section({ title, hint, children }: { title: string; hint: string; children: React.ReactNode }) {
  const { colors } = useTheme();
  return (
    <View style={styles.section}>
      <Text style={[paymentStyles.label, styles.sectionTitle, { color: colors.textSecondary }]} accessibilityRole="header">{title}</Text>
      <View style={[styles.group, { backgroundColor: colors.surface, borderColor: colors.border }]}>{children}</View>
      <Text style={[paymentStyles.sub, styles.sectionHint, { color: colors.textSecondary }]}>{hint}</Text>
    </View>
  );
}

/** A product to buy. `quoted`: shows what it costs now (an upgrade, with the credit off), not its list price. */
function OptionRow({ product, planName, first, quoted, onPress }: {
  product: Product;
  planName: string;
  first: boolean;
  quoted?: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const { data: quote, isLoading } = useQuote(quoted ? product.code : undefined);
  const list = formatMoney(product.price, product.currency);
  const now = quote ? formatMoney(quote.pay, product.currency) : list;
  const title = `${planName}, ${durationText(product.days ?? 0)}`;
  return (
    <TouchableOpacity
      style={[styles.option, !first && { borderTopWidth: 1, borderTopColor: colors.border }]}
      onPress={onPress}
      activeOpacity={0.8}
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${now}`}
    >
      <ProductIcon kind="subscription" planName={planName} size={36} />
      <View style={styles.optionText}>
        <Text style={[styles.optionTitle, { color: colors.text }]}>{title}</Text>
        {quoted && quote && quote.credit > 0 && (
          <Text style={[paymentStyles.sub, { color: colors.success }]}>
            {quote.converted ? `Free: becomes ${quote.days} days` : `${list} − ${formatMoney(quote.credit, product.currency)} left on your pass`}
          </Text>
        )}
        {quoted && quote && quote.credit === 0 && quote.days > (product.days ?? 0) && (
          <Text style={[paymentStyles.sub, { color: colors.success }]}>+{quote.days - (product.days ?? 0)} days for what’s left</Text>
        )}
      </View>
      {quoted && isLoading ? (
        <ActivityIndicator size="small" color={colors.textSecondary} />
      ) : (
        <Text style={[styles.optionPrice, paymentStyles.money, { color: colors.text }]}>{now}</Text>
      )}
      <ChevronRight size={18} color={colors.textSecondary} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 32, gap: 16 },
  loading: { marginTop: 60 },
  empty: { alignItems: 'center', gap: 12, paddingTop: 48, paddingHorizontal: 16 },
  emptyIcon: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { ...font('extrabold', 18, 24) },
  emptyText: { ...font('medium', 14, 20), textAlign: 'center', marginBottom: 6 },
  card: { padding: 16, gap: 14 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  plan: { ...font('extrabold', 20, 26), flex: 1 },
  table: { gap: 10 },
  tableRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  key: { ...font('semibold', 14, 20) },
  value: { ...font('extrabold', 14, 20), textAlign: 'right', flexShrink: 1 },
  note: { ...font('medium', 13, 18) },
  section: { gap: 8 },
  sectionTitle: { marginHorizontal: 4 },
  sectionHint: { marginHorizontal: 4 },
  group: { borderRadius: 20, borderWidth: 1, overflow: 'hidden' },
  option: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 12 },
  optionText: { flex: 1, minWidth: 0, gap: 2 },
  optionTitle: { ...font('bold', 15, 20) },
  optionPrice: { ...font('extrabold', 14) },
  plans: { marginTop: 4 },
});
