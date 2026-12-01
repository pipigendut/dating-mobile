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

export type SubscriptionSource = 'paid' | 'promo' | 'admin';
export type StorePlatform = 'ios' | 'android';

/**
 * The user's running subscription: when it started and ends, where it came
 * from, and whether it renews. Only a store subscription (App Store, Google
 * Play) renews; a web pass, a promo or an admin grant runs out.
 */
export interface SubscriptionInfo {
  plan_name: string;
  plan_rank: number;
  started_at: string;
  ends_at: string;
  source: SubscriptionSource;
  store?: StorePlatform;
  renews: boolean;
  /** How many days the product bought was for (30, 365); absent for a promo or an admin grant. */
  period_days?: number;
  /** The product code bought, when it was bought; bought_on where. */
  product?: string;
  bought_on?: 'web' | StorePlatform;
  /**
   * Days a store subscription runs on after its billing period: what was
   * left of the plan it replaced, and days bought on the web. ends_at
   * includes them; period_ends_at is when the store period ends (and it
   * renews, when it renews).
   */
  carried_days?: number;
  period_ends_at?: string;
}

export interface MonetizationStatus {
  is_premium: boolean;
  plan_name: string;
  subscription?: SubscriptionInfo;
  features: Record<string, boolean>;
  consumables: Record<string, number>;
}
