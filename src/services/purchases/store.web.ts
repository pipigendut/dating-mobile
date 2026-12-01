import { PlanChange, ProductKind, StoreOutcome, StoreProduct, StoreState } from './types';

/** The web sells through its own payment methods (checkout), not a store. */

const reason = 'Store purchases are not available on the web.';

export const storeState: StoreState = { available: false, reason };

export function identify(_userId: string | null): Promise<void> {
  return Promise.resolve();
}

export function storeProducts(_ids: string[], _kind: ProductKind): Promise<StoreProduct[]> {
  return Promise.reject(new Error(reason));
}

export function buyInStore(_id: string, _kind: ProductKind, _change?: PlanChange): Promise<StoreOutcome> {
  return Promise.reject(new Error(reason));
}

export function restoreStorePurchases(): Promise<void> {
  return Promise.reject(new Error(reason));
}
