import { ProductKind } from '../../shared/types/monetization';

export type StoreName = 'App Store' | 'Google Play';

/** Whether this build can buy in a store, and which. */
export type StoreState = { available: true; name: StoreName } | { available: false; reason: string };

/** A product as the store sells it, priced in the user's store currency. */
export interface StoreProduct {
  id: string;
  /** Localized by the store, e.g. "Rp 549.000". */
  priceText: string;
  price: number;
  currency: string;
  /** For a subscription: what it comes to per month, localized. */
  pricePerMonthText: string | null;
}

/** How a store purchase ended. "pending": waiting for approval (Ask to Buy, a pending payment). */
/**
 * A store subscription bought while another of the user's runs: how it
 * replaces that one. Google Play needs to be told (else both bill); the App
 * Store does it by itself within a subscription group.
 */
export type PlanChange = 'upgrade' | 'crossgrade' | 'downgrade';

export type StoreOutcome = 'purchased' | 'cancelled' | 'pending';

export type { ProductKind };
