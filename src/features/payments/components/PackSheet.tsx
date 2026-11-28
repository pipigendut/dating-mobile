import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { Button } from '../../../shared/components/ui/Button';
import { useTheme } from '../../../shared/hooks/useTheme';
import { font, radius } from '../../../shared/theme/theme';
import { useConsumables } from '../../../services/api/monetization';
import { storeState } from '../../../services/purchases/store';
import { useUserStore } from '../../../store/useUserStore';
import { ConsumableType } from '../../../shared/types/monetization';
import { consumableWord, formatMoney, plural, savingPercent } from '../format';
import { useBuy, usePricedProducts } from '../useBuy';
import { ProductIcon } from './PaymentParts';
import { Badge, BuySheet, CloseButton, StorePhaseNote, Unavailable, sheetStyles } from './BuySheet';

const COPY: Record<ConsumableType, { title: string; text: string; keep: string }> = {
  boost: {
    title: 'Boost your profile',
    text: 'Be one of the first people others see for 30 minutes.',
    keep: "Boosts don't expire. Use one from Discover any time.",
  },
  crush: {
    title: 'Send a Crush',
    text: "Stand out: they see your Crush before anyone else's like.",
    keep: "Crushes don't expire.",
  },
};

function storeFine(): string {
  if (!storeState.available) return '';
  return storeState.name === 'App Store' ? 'Charged to your Apple ID. Prices from the App Store.' : 'Paid through Google Play.';
}

/** Packs of Boosts or Crushes: choose one, then buy it. */
export function PackSheet({ type, isOpen, onClose }: { type: ConsumableType; isOpen: boolean; onClose: () => void }) {
  const { colors } = useTheme();
  const { data: packs = [], isLoading } = useConsumables(type);
  const { priced, loading, unavailable } = usePricedProducts(packs, 'consumable');
  const have = useUserStore((s) => s.userData.consumables?.find((c) => c.itemType === type)?.amount ?? 0);
  const [code, setCode] = useState<string>();
  const { buy, store } = useBuy(onClose);
  const copy = COPY[type];

  useEffect(() => {
    if (priced.length && !priced.some((p) => p.product.code === code)) {
      setCode(priced[Math.floor(priced.length / 2)].product.code);
    }
  }, [priced, code]);

  const choice = priced.find((p) => p.product.code === code);
  const base = priced[0];
  const best = priced.reduce(
    (top, p) => {
      const save = base ? savingPercent({ price: base.price, units: base.product.amount ?? 0 }, { price: p.price, units: p.product.amount ?? 0 }) : 0;
      return save > top.save ? { code: p.product.code, save } : top;
    },
    { code: '', save: 0 },
  );
  const isWeb = Platform.OS === 'web';

  return (
    <BuySheet visible={isOpen} onClose={onClose}>
      <View style={styles.closeRow}>
        <CloseButton onPress={onClose} />
      </View>
      <View style={styles.hero}>
        <ProductIcon kind="consumable" itemType={type} size={64} />
        <Text style={[sheetStyles.h2, { color: colors.text }]} accessibilityRole="header">{copy.title}</Text>
        <Text style={[sheetStyles.muted, styles.center, { color: colors.textSecondary }]}>{copy.text}</Text>
        <View style={[styles.have, { backgroundColor: colors.surface2 }]}>
          <Text style={[styles.haveText, { color: colors.textSecondary }]}>You have {plural(have, consumableWord(type, 1), consumableWord(type, 2))}</Text>
        </View>
      </View>

      {isLoading || loading ? (
        <ActivityIndicator color={colors.primary} />
      ) : unavailable ? (
        <Unavailable reason={unavailable} />
      ) : (
        <View style={styles.packs} accessibilityRole="radiogroup" accessibilityLabel="Pack">
          {priced.map((p) => {
            const on = p.product.code === code;
            const amount = p.product.amount ?? 0;
            return (
              <TouchableOpacity
                key={p.product.code}
                style={[
                  sheetStyles.option,
                  styles.pack,
                  { backgroundColor: colors.background, borderColor: colors.border },
                  on && { backgroundColor: colors.primarySoft, borderColor: colors.primary },
                ]}
                onPress={() => setCode(p.product.code)}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                accessibilityLabel={`${amount} ${consumableWord(type, amount)}, ${p.text}`}
              >
                {best.code === p.product.code && <Badge label={`SAVE ${best.save}%`} centered />}
                <Text style={[styles.n, { color: colors.text }]}>{amount}</Text>
                <Text style={[styles.what, { color: colors.textSecondary }]}>{consumableWord(type, amount)}</Text>
                <Text style={[styles.price, { color: colors.text }]} numberOfLines={1} adjustsFontSizeToFit>{p.text}</Text>
                <Text style={[styles.each, { color: colors.textSecondary }]} numberOfLines={1}>
                  {amount > 1 ? `${formatMoney(p.price / amount, p.currency)} each` : ' '}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      {choice && (
        <Button
          title={`${isWeb ? 'Continue' : `Buy ${plural(choice.product.amount ?? 0, consumableWord(type, 1), consumableWord(type, 2))}`} · ${choice.text}`}
          onPress={() => buy(choice.product)}
          loading={store.busy}
          style={sheetStyles.bigButton}
          textStyle={sheetStyles.bigButtonText}
        />
      )}
      <StorePhaseNote state={store} onDismiss={store.reset} />
      <Text style={[sheetStyles.fine, { color: colors.textSecondary }]}>{isWeb ? copy.keep : storeFine()}</Text>
    </BuySheet>
  );
}

const styles = StyleSheet.create({
  closeRow: { position: 'absolute', top: 18, right: 0, zIndex: 1 },
  hero: { alignItems: 'center', gap: 8, paddingTop: 4 },
  center: { textAlign: 'center' },
  have: { height: 28, paddingHorizontal: 12, borderRadius: radius.pill, justifyContent: 'center' },
  haveText: { ...font('bold', 13) },
  packs: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, paddingTop: 10 },
  pack: { flexBasis: '30%', flexGrow: 1, alignItems: 'center', gap: 2, paddingTop: 16, paddingBottom: 12, paddingHorizontal: 6 },
  n: { ...font('extrabold', 26, 30) },
  what: { ...font('semibold', 12) },
  price: { ...font('extrabold', 14), marginTop: 8, fontVariant: ['tabular-nums'] },
  each: { ...font('regular', 11), fontVariant: ['tabular-nums'] },
});
