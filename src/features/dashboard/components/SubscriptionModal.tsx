import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Check, Coins, Crown, Eye, Globe, Heart, Image, RotateCcw, ShieldOff, Star, Zap } from 'lucide-react-native';

import { Button } from '../../../shared/components/ui/Button';
import { useTheme } from '../../../shared/hooks/useTheme';
import { font, radius } from '../../../shared/theme/theme';
import { usePlans } from '../../../services/api/monetization';
import { PlanOffer } from '../../../shared/types/monetization';
import { planLook } from '../../payments/planLook';
import { durationText, perPeriod, renewsText, savingPercent } from '../../payments/format';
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

function initialPlan(plans: PlanOffer[], wanted: string | undefined): PlanOffer | undefined {
  const w = wanted?.toLowerCase();
  return (
    plans.find((p) => p.id === wanted || p.name.toLowerCase() === w) ??
    plans.find((p) => p.name.toLowerCase() === 'premium') ??
    plans[0]
  );
}

/** The plans for sale: choose one and how long, then buy it (checkout on the web, the store in the apps). */
export const SubscriptionModal: React.FC<SubscriptionModalProps> = ({ isVisible, onClose, initialPlanId }) => {
  const { colors } = useTheme();
  const { data: plans, isLoading } = usePlans();
  const [planId, setPlanId] = useState<string>();
  const [productCode, setProductCode] = useState<string>();
  const { buy, store } = useBuy(onClose);

  useEffect(() => {
    if (isVisible && plans?.length) setPlanId(initialPlan(plans, initialPlanId)?.id);
  }, [isVisible, plans, initialPlanId]);

  const plan = plans?.find((p) => p.id === planId);
  const { priced, loading, unavailable } = usePricedProducts(plan?.products ?? [], 'subscription');

  useEffect(() => {
    if (priced.length && !priced.some((p) => p.product.code === productCode)) {
      setProductCode(priced[priced.length - 1].product.code);
    }
  }, [priced, productCode]);

  const choice = priced.find((p) => p.product.code === productCode);
  const look = planLook(plan?.name);

  const buttonTitle = (c: PricedProduct) =>
    isWeb ? `Continue · ${c.text}` : `Subscribe · ${c.text}${perPeriod(c.product.days ?? 0)}`;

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
                    <Text style={[styles.segText, { color: on ? colors.background : colors.textSecondary }, on && styles.segTextOn]}>{p.name}</Text>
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
                const on = c.product.code === productCode;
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
                    ]}
                    onPress={() => setProductCode(c.product.code)}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: on }}
                  >
                    {save > 0 && <Badge label={`SAVE ${save}%`} />}
                    <View style={[sheetStyles.radio, { borderColor: on ? colors.primary : colors.textSecondary }, on && sheetStyles.radioOn]} />
                    <View style={styles.dur}>
                      <Text style={[styles.optTitle, { color: colors.text }]}>{durationText(days)}</Text>
                      <Text style={[styles.optSub, { color: colors.textSecondary }]}>{isWeb ? `${days} days` : renewsText(days)}</Text>
                    </View>
                    <View style={styles.price}>
                      <Text style={[styles.optTitle, styles.money, { color: colors.text }]}>{c.text}</Text>
                      {!!c.perMonthText && (
                        <Text style={[styles.optSub, styles.money, { color: colors.textSecondary }]}>{c.perMonthText} / month</Text>
                      )}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}

          {choice && (
            <Button
              title={buttonTitle(choice)}
              onPress={() => buy(choice.product)}
              loading={store.busy}
              style={sheetStyles.bigButton}
              textStyle={sheetStyles.bigButtonText}
            />
          )}
          <StorePhaseNote state={store} onDismiss={store.reset} />

          {isWeb ? (
            choice && (
              <Text style={[sheetStyles.fine, { color: colors.textSecondary }]}>
                Paid once, for {durationText(choice.product.days ?? 0)}. It doesn’t renew on its own.
              </Text>
            )
          ) : (
            <RenewalTerms />
          )}
        </>
      )}
    </BuySheet>
  );
};

const styles = StyleSheet.create({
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
