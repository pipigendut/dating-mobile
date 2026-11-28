export type ProductKind = 'subscription' | 'consumable';
export type ConsumableType = 'boost' | 'crush';

/**
 * Something for sale: days of a plan, or an amount of boosts or crushes. The
 * store product IDs are what the App Store and Google Play sell it as.
 */
export interface Product {
  code: string;
  name: string;
  kind: ProductKind;
  days?: number;
  item_type?: ConsumableType;
  amount?: number;
  price: number;
  currency: string;
  apple_product_id?: string;
  google_product_id?: string;
}

export interface PlanFeature {
  feature_key: string;
  display_title: string;
  category: string;
  icon: string;
  is_consumable: boolean;
  amount: number;
}

/** A plan, what it gives, and the products selling it for a number of days. */
export interface PlanOffer {
  id: string;
  name: string;
  rank: number;
  features: PlanFeature[];
  products: Product[];
}

/** GET /products: everything for sale. */
export interface Catalog {
  plans: PlanOffer[];
  consumables: Product[];
}

export interface MonetizationStatus {
  is_premium: boolean;
  plan_name: string;
  features: Record<string, boolean>;
  consumables: Record<string, number>;
}
