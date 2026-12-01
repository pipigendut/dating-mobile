import { useCallback, useState } from 'react';
import { Platform } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { paymentKeys, paymentsApi, refreshAfterPayment } from '../api/payments';
import { fetchProducts, fetchStatus, findProduct, monetizationKeys } from '../api/monetization';
import { Product, ProductKind } from '../../shared/types/monetization';
import { buyInStore, restoreStorePurchases, storeProducts, storeState } from './store';
import { waitForStoreOrder } from './confirm';
import { PlanChange, StoreProduct } from './types';

/** The id the store of this platform sells a product as. */
export function storeIdOf(product: Product): string | undefined {
  if (Platform.OS === 'ios') return product.apple_product_id;
  if (Platform.OS === 'android') return product.google_product_id;
  return undefined;
}

/** The store's own price for each product it sells, by product code. */
export function useStoreProducts(products: Product[], kind: ProductKind) {
  const ids = products.map(storeIdOf).filter((id): id is string => !!id).sort();
  return useQuery({
    queryKey: ['store', 'products', kind, ...ids],
    queryFn: async () => {
      const found = await storeProducts(ids, kind);
      const byId = new Map(found.map((p) => [p.id, p]));
      const byCode = new Map<string, StoreProduct>();
      for (const product of products) {
        const storeProduct = byId.get(storeIdOf(product) ?? '');
        if (storeProduct) byCode.set(product.code, storeProduct);
      }
      return byCode;
    },
    enabled: storeState.available && ids.length > 0,
    staleTime: 1000 * 60 * 30,
  });
}

/**
 * Where a store purchase stands: "confirming" while waiting for the backend
 * to hear of it from the store, "slow" when it has not yet after a while.
 */
export type StorePurchasePhase =
  | { phase: 'idle' }
  | { phase: 'buying' }
  | { phase: 'confirming' }
  | { phase: 'done' }
  | { phase: 'slow' }
  | { phase: 'pending' }
  | { phase: 'error'; message: string };

/** How a subscription bought now changes the store subscription the user has, if they have one. */
async function planChange(queryClient: ReturnType<typeof useQueryClient>, product: Product): Promise<PlanChange | undefined> {
  if (product.kind !== 'subscription') return undefined;
  const status = await queryClient.fetchQuery({ queryKey: monetizationKeys.status(), queryFn: fetchStatus });
  const current = status.subscription;
  if (!current?.store) return undefined;
  const catalog = await queryClient.fetchQuery({ queryKey: monetizationKeys.products(), queryFn: fetchProducts });
  const rank = findProduct(catalog, product.code)?.plan?.rank;
  if (rank === undefined) return undefined;
  if (rank > current.plan_rank) return 'upgrade';
  return rank < current.plan_rank ? 'downgrade' : 'crossgrade';
}

const errorMessage = (e: unknown) =>
  (e as { message?: string } | undefined)?.message || "The purchase didn't go through. Please try again.";

/** Buys a product in the store, then waits until the backend has it. */
export function useStorePurchase() {
  const queryClient = useQueryClient();
  const [state, setState] = useState<StorePurchasePhase>({ phase: 'idle' });

  const buy = useCallback(
    async (product: Product) => {
      setState({ phase: 'buying' });
      try {
        const methods = await queryClient.fetchQuery({
          queryKey: paymentKeys.methods(product.code),
          queryFn: () => paymentsApi.methods(product.code),
        });
        const method = methods.find((m) => m.group === 'store' && m.store_product_id);
        if (!method?.store_product_id) {
          setState({ phase: 'error', message: "This can't be bought in the app right now." });
          return;
        }
        const before = await paymentsApi.orders(1);
        const change = await planChange(queryClient, product);
        const outcome = await buyInStore(method.store_product_id, product.kind, change);
        if (outcome === 'cancelled') {
          setState({ phase: 'idle' });
          return;
        }
        if (outcome === 'pending') {
          setState({ phase: 'pending' });
          return;
        }
        setState({ phase: 'confirming' });
        const confirmed = await waitForStoreOrder({
          productCode: product.code,
          known: new Set(before.items.map((o) => o.id)),
          latestOrders: async () => (await paymentsApi.orders(1)).items,
        });
        refreshAfterPayment(queryClient);
        setState({ phase: confirmed ? 'done' : 'slow' });
      } catch (e) {
        setState({ phase: 'error', message: errorMessage(e) });
      }
    },
    [queryClient],
  );

  const reset = useCallback(() => setState({ phase: 'idle' }), []);

  return { ...state, buy, reset, busy: state.phase === 'buying' || state.phase === 'confirming' };
}

/** Restores the user's store purchases, then reloads what they have. */
export function useRestorePurchases() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: restoreStorePurchases,
    onSuccess: () => refreshAfterPayment(queryClient),
  });
}
