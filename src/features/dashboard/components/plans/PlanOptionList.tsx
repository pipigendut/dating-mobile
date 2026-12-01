/** The plan's lengths to choose from, each with its price and what the user's current plan adds. */
import React from 'react';
import { Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { useTheme } from '../../../../shared/hooks/useTheme';
import { font } from '../../../../shared/theme/theme';
import { useQuote } from '../../../../services/api/payments';
import { SubscriptionInfo } from '../../../../shared/types/monetization';
import { durationText, formatMoney, plural, renewsText, savingPercent } from '../../../payments/format';
import { OptionState } from '../../../payments/subscription';
import { PricedProduct } from '../../../payments/useBuy';
import { Badge, sheetStyles } from '../../../payments/components/BuySheet';

const isWeb = Platform.OS === 'web';

interface PlanOptionListProps {
  priced: PricedProduct[];
  productCode: string | undefined;
  onSelect: (code: string) => void;
  stateOf: (c: PricedProduct) => OptionState;
  sub: SubscriptionInfo | undefined;
}

export function PlanOptionList({ priced, productCode, onSelect, stateOf, sub }: PlanOptionListProps) {
  const { colors } = useTheme();

  return (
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
            onPress={() => onSelect(c.product.code)}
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
  );
}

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
  optionOff: { opacity: 0.45 },
  credit: { ...font('bold', 12) },
  options: { gap: 10, marginTop: 4 },
  option: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  dur: { flex: 1, gap: 2 },
  price: { alignItems: 'flex-end', gap: 2 },
  optTitle: { ...font('extrabold', 16) },
  optSub: { ...font('medium', 12) },
  money: { fontVariant: ['tabular-nums'] },
});
