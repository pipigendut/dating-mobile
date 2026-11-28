import { useEffect } from 'react';
import { Platform } from 'react-native';
import { useNavigation } from '@react-navigation/native';

import { Product, ProductKind } from '../../shared/types/monetization';
import { useStoreProducts, useStorePurchase } from '../../services/purchases/useStore';
import { storeState } from '../../services/purchases/store';
import { useToastStore } from '../../store/useToastStore';
import { formatMoney } from './format';

/** A product with the price this platform sells it at: ours on the web, the store's in the apps. */
export interface PricedProduct {
  product: Product;
  price: number;
  currency: string;
  text: string;
  /** For plans longer than a month: what it comes to per month. */
  perMonthText?: string;
}

const monthsIn = (days: number) => (days === 365 ? 12 : days / 30);

/**
 * The products a sheet sells, priced for this platform. In the apps a product
 * the store does not sell is left out; `unavailable` says why nothing can be
 * bought.
 */
export function usePricedProducts(products: Product[], kind: ProductKind): {
  priced: PricedProduct[];
  loading: boolean;
  unavailable?: string;
} {
  const store = useStoreProducts(products, kind);

  if (Platform.OS === 'web') {
    return {
      loading: false,
      priced: products.map((p) => ({
        product: p,
        price: p.price,
        currency: p.currency,
        text: formatMoney(p.price, p.currency),
        perMonthText: p.days && p.days > 31 ? formatMoney(p.price / monthsIn(p.days), p.currency) : undefined,
      })),
    };
  }
  if ('reason' in storeState) return { priced: [], loading: false, unavailable: storeState.reason };
  if (store.isLoading) return { priced: [], loading: true };
  if (store.error) return { priced: [], loading: false, unavailable: "Couldn't reach the store. Please try again later." };

  const priced: PricedProduct[] = [];
  for (const p of products) {
    const s = store.data?.get(p.code);
    if (!s) continue;
    priced.push({
      product: p,
      price: s.price,
      currency: s.currency,
      text: s.priceText,
      perMonthText: p.days && p.days > 31 ? (s.pricePerMonthText ?? undefined) : undefined,
    });
  }
  return priced.length > 0
    ? { priced, loading: false }
    : { priced, loading: false, unavailable: "This isn't for sale in the app right now." };
}

/**
 * Buying from a sheet: on the web it goes to checkout, in the apps straight
 * to the store's purchase sheet (the store is the only way to pay there).
 */
export function useBuy(onClose: () => void) {
  const navigation = useNavigation<any>();
  const store = useStorePurchase();
  const showToast = useToastStore((s) => s.showToast);
  const { phase, reset } = store;

  useEffect(() => {
    if (phase !== 'done') return;
    showToast("You're all set. Thanks for your purchase!", 'success');
    reset();
    onClose();
  }, [phase, reset, onClose, showToast]);

  const buy = (product: Product) => {
    if (Platform.OS === 'web') {
      onClose();
      navigation.navigate('Checkout', { product: product.code });
    } else {
      store.buy(product);
    }
  };

  return { buy, store };
}
