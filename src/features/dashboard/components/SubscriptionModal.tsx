import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Check, CircleCheck, Coins, Crown, Eye, Globe, Heart, Image, RefreshCw, RotateCcw, ShieldOff, Star, Zap } from 'lucide-react-native';

import { Button } from '../../../shared/components/ui/Button';
import { useTheme } from '../../../shared/hooks/useTheme';
import { font, radius } from '../../../shared/theme/theme';
import { usePlans, useSubscriptionStatus } from '../../../services/api/monetization';
import { useQuote } from '../../../services/api/payments';
import { PlanOffer, StorePlatform, SubscriptionInfo } from '../../../shared/types/monetization';
import { planLook } from '../../payments/planLook';
import { dayMonth, durationText, formatMoney, perPeriod, plural, renewsText, savingPercent } from '../../payments/format';
import { OptionState, haveText, optionState } from '../../payments/subscription';
import { PricedProduct, useBuy, usePricedProducts } from '../../payments/useBuy';
import { Badge, BuySheet, CloseButton, RenewalTerms, StorePhaseNote, Unavailable, sheetStyles } from '../../payments/components/BuySheet';

interface SubscriptionModalProps {
  isVisible: boolean;
  onClose: () => void;
  /** The plan to show first, by id or name; Premium otherwise. */
  initialPlanId?: string;
}

const FEATURE_ICONS: Record<string, typeof Heart> = { Heart, Eye, Star, Zap, Globe, ShieldOff, Check, Crown, Coins, RotateCcw, Image };

const isWeb = Platform.OS === 'web';
const platform: 'web' | StorePlatform = isWeb ? 'web' : Platform.OS === 'ios' ? 'ios' : 'android';

/** The tab to open on: the one asked for, else the user's plan, else Premium. */
function initialPlan(plans: PlanOffer[], wanted: string | undefined, sub: SubscriptionInfo | undefined): PlanOffer | undefined {
  const w = wanted?.toLowerCase();
  return (
    plans.find((p) => p.id === wanted || p.name.toLowerCase() === w) ??
    (sub && plans.find((p) => p.rank === sub.plan_rank)) ??
    plans.find((p) => p.name.toLowerCase() === 'premium') ??
    plans[0]
  );
}

/** The plans for sale: choose one and how long, then buy it (checkout on the web, the store in the apps). */
export const SubscriptionModal: React.FC<SubscriptionModalProps> = ({ isVisible, onClose, initialPlanId }) => {
  const { colors } = useTheme();
  const { data: plans, isLoading } = usePlans();
  const { data: status, isLoading: statusLoading } = useSubscriptionStatus();
  const sub = status?.subscription;
  const [planId, setPlanId] = useState<string>();
  const [productCode, setProductCode] = useState<string>();
  const { buy, store } = useBuy(onClose);

  useEffect(() => {
    if (isVisible && plans?.length && !statusLoading) setPlanId(initialPlan(plans, initialPlanId, sub)?.id);
  }, [isVisible, plans, initialPlanId, sub, statusLoading]);

  const plan = plans?.find((p) => p.id === planId);
  const { priced, loading, unavailable } = usePricedProducts(plan?.products ?? [], 'subscription');

  // What each option does given the plan the user has; one not for sale is greyed out.
  const stateOf = (c: PricedProduct): OptionState => (plan ? optionState(sub, plan, c.product, platform) : { kind: 'buy' });
  const open = priced.filter((c) => stateOf(c).kind !== 'off');

  useEffect(() => {
    if (open.length && !open.some((p) => p.product.code === productCode)) {
      setProductCode(open[open.length - 1].product.code);
    }
  }, [open, productCode]);

  const choice = open.find((p) => p.product.code === productCode);
  const state = choice ? stateOf(choice) : undefined;
  const look = planLook(plan?.name);
  // An upgrade on the web costs what its quote says (the running pass's worth off).
  const { data: quote } = useQuote(choice && state?.kind === 'upgrade' ? choice.product.code : undefined);
  const firstOff = priced.map(stateOf).find((st): st is { kind: 'off'; why: string } => st.kind === 'off');

  const buttonTitle = (c: PricedProduct) => {
    switch (state?.kind) {
      case 'extend':
        return `Extend · ${c.text}`;
      case 'upgrade':
        return `Upgrade · ${quote ? formatMoney(quote.pay, c.currency) : c.text}`;
      case 'change':
        return `Change to ${plan?.name}`;
    }
    return isWeb ? `Continue · ${c.text}` : `Subscribe · ${c.text}${perPeriod(c.product.days ?? 0)}`;
  };

  const webTerms = (c: PricedProduct) => {
    const length = durationText(c.product.days ?? 0);
    if (state?.kind === 'extend' && sub) return `Adds ${length} after ${dayMonth(sub.ends_at)}. Paid once; it doesn’t renew.`;
    if (state?.kind === 'upgrade' && sub) return `Starts now and replaces your ${sub.plan_name}. Paid once; it doesn’t renew.`;
    return `Paid once, for ${length}. It doesn’t renew on its own.`;
  };

  return (
    <BuySheet visible={isVisible} onClose={onClose}>
      {isLoading || !plans ? (
        <ActivityIndicator style={styles.loading} color={colors.primary} />
      ) : (
        <>
          <View style={styles.hero}>
            <LinearGradient colors={look.gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.heroIcon}>
              <look.Icon size={24} color="#FFFFFF" fill="#FFFFFF" />
            </LinearGradient>
            <View style={styles.heroText}>
              <Text style={[sheetStyles.h2, { color: colors.text }]} accessibilityRole="header">Swipee {plan?.name}</Text>
              {!!look.tagline && <Text style={[sheetStyles.muted, { color: colors.textSecondary }]}>{look.tagline}</Text>}
            </View>
            <CloseButton onPress={onClose} />
          </View>

          {!!sub && (
            <View style={[styles.have, { backgroundColor: colors.successSoft }]} accessibilityRole="text">
              {sub.store && sub.renews ? (
                <RefreshCw size={16} color={colors.success} strokeWidth={2.6} />
              ) : (
                <CircleCheck size={16} color={colors.success} strokeWidth={2.6} />
              )}
              <Text style={[styles.haveText, { color: colors.text }]}>{haveText(sub, platform)}</Text>
            </View>
          )}

          {plans.length > 1 && (
            <View style={[styles.seg, { backgroundColor: colors.background, borderColor: colors.border }]} accessibilityRole="tablist">
              {plans.map((p) => {
                const on = p.id === planId;
                return (
                  <TouchableOpacity
                    key={p.id}
                    style={[styles.segButton, on && { backgroundColor: colors.text }]}
                    onPress={() => setPlanId(p.id)}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: on }}
                  >
                    <Text style={[styles.segText, { color: on ? colors.background : colors.textSecondary }, on && styles.segTextOn]}>
                      {p.name}
                      {sub && p.rank === sub.plan_rank ? ' ✓' : ''}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}

          {!!plan?.features.length && (
            <View style={styles.features}>
              {plan.features.map((f) => {
                const Icon = FEATURE_ICONS[f.icon] ?? Check;
                return (
                  <View key={f.feature_key} style={styles.feature}>
                    <View style={[styles.featureIcon, { backgroundColor: colors.primarySoft }]}>
                      <Icon size={16} color={colors.primaryText} strokeWidth={2.4} />
                    </View>
                    <Text style={[styles.featureText, { color: colors.text }]}>{f.display_title}</Text>
                  </View>
                );
              })}
            </View>
          )}

          {loading ? (
            <ActivityIndicator color={colors.primary} />
          ) : unavailable ? (
            <Unavailable reason={unavailable} />
          ) : (
            <View style={styles.options} accessibilityRole="radiogroup" accessibilityLabel="How long">
              {priced.map((c) => {
                const st = stateOf(c);
                const off = st.kind === 'off';
                const on = !off && c.product.code === productCode;
                const days = c.product.days ?? 0;
                const save = savingPercent(
                  { price: priced[0].price, units: priced[0].product.days ?? 0 },
                  { price: c.price, units: days },
                );
                return (
                  <TouchableOpacity
                    key={c.product.code}
                    style={[
                      sheetStyles.option,
                      styles.option,
                      { backgroundColor: colors.background, borderColor: colors.border },
                      on && { backgroundColor: colors.primarySoft, borderColor: colors.primary },
                      off && styles.optionOff,
                    ]}
                    onPress={() => setProductCode(c.product.code)}
                    disabled={off}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: on, disabled: off }}
                  >
                    {save > 0 && !off && <Badge label={`SAVE ${save}%`} />}
                    <View style={[sheetStyles.radio, { borderColor: on ? colors.primary : colors.textSecondary }, on && sheetStyles.radioOn]} />
                    <View style={styles.dur}>
                      <Text style={[styles.optTitle, { color: colors.text }]}>{durationText(days)}</Text>
                      <Text style={[styles.optSub, { color: colors.textSecondary }]}>
                        {off ? st.why : isWeb ? `${days} days` : renewsText(days)}
                      </Text>
                      {!off && <QuoteLine product={c.product.code} currency={c.currency} listText={c.text} state={st} sub={sub} />}
                    </View>
                    <View style={styles.price}>
                      <Text style={[styles.optTitle, styles.money, { color: colors.text }]}>
                        <OptionPrice product={c.product.code} currency={c.currency} listText={c.text} state={st} />
                      </Text>
                      {!!c.perMonthText && (
                        <Text style={[styles.optSub, styles.money, { color: colors.textSecondary }]}>{c.perMonthText} / month</Text>
                      )}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}

          {choice ? (
            <Button
              title={buttonTitle(choice)}
              onPress={() => buy(choice.product)}
              loading={store.busy}
              style={sheetStyles.bigButton}
              textStyle={sheetStyles.bigButtonText}
            />
          ) : (
            !loading &&
            !unavailable &&
            firstOff && (
              <Button
                title={plan && sub && plan.rank < sub.plan_rank ? 'You have a higher plan' : 'Not available now'}
                onPress={() => undefined}
                disabled
                variant="secondary"
                style={sheetStyles.bigButton}
                textStyle={sheetStyles.bigButtonText}
              />
            )
          )}
          <StorePhaseNote state={store} onDismiss={store.reset} />

          {isWeb ? (
            choice && <Text style={[sheetStyles.fine, { color: colors.textSecondary }]}>{webTerms(choice)}</Text>
          ) : (
            <RenewalTerms />
          )}
        </>
      )}
    </BuySheet>
  );
};

/** What an option costs now: on the web an upgrade's price after the credit, else its list price. */
function OptionPrice({ product, currency, listText, state }: { product: string; currency: string; listText: string; state: OptionState }) {
  const { data: quote } = useQuote(state.kind === 'upgrade' ? product : undefined);
  return <>{quote ? formatMoney(quote.pay, currency) : listText}</>;
}

/**
 * The line under an option that says what the plan the user has adds: on
 * the web an upgrade's credit, in the apps the days of a pass or promo kept
 * after each store period.
 */
function QuoteLine({ product, currency, listText, state, sub }: {
  product: string;
  currency: string;
  listText: string;
  state: OptionState;
  sub: SubscriptionInfo | undefined;
}) {
  const { colors } = useTheme();
  const wanted = state.kind === 'upgrade' || (!isWeb && state.kind === 'buy' && !!sub && !sub.store);
  const { data: quote } = useQuote(wanted ? product : undefined);
  if (!quote) return null;
  let text = '';
  if (state.kind === 'upgrade') {
    if (quote.converted) text = `Free: what’s left of your pass becomes ${quote.days} days`;
    else if (quote.credit > 0) text = `${listText} − ${formatMoney(quote.credit, currency)} left on your pass`;
    else if (quote.days > 0 && sub && quote.until) text = `Your ${sub.plan_name} days left are added`;
  } else if (quote.carried_days) {
    text = `+${plural(quote.carried_days, 'day', 'days')} kept from your ${sub?.plan_name ?? 'plan'}`;
  }
  return text ? <Text style={[styles.credit, { color: colors.success }]}>{text}</Text> : null;
}

const styles = StyleSheet.create({
  have: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 16 },
  haveText: { ...font('semibold', 13, 18), flex: 1 },
  optionOff: { opacity: 0.45 },
  credit: { ...font('bold', 12) },
  loading: { paddingVertical: 60 },
  hero: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  heroIcon: { width: 48, height: 48, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  heroText: { flex: 1, gap: 2 },
  seg: { flexDirection: 'row', padding: 4, borderRadius: radius.pill, borderWidth: 1 },
  segButton: { flex: 1, height: 36, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  segText: { ...font('semibold', 14) },
  segTextOn: { ...font('extrabold', 14) },
  features: { gap: 10 },
  feature: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  featureIcon: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  featureText: { ...font('semibold', 14), flex: 1 },
  options: { gap: 10, marginTop: 4 },
  option: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  dur: { flex: 1, gap: 2 },
  price: { alignItems: 'flex-end', gap: 2 },
  optTitle: { ...font('extrabold', 16) },
  optSub: { ...font('medium', 12) },
  money: { fontVariant: ['tabular-nums'] },
});
