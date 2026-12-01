import { ConsumableType, ProductKind } from './monetization';

export type PaymentMethodGroup = 'qris' | 'ewallet' | 'va' | 'card' | 'store';

/**
 * A way to pay on this platform. A store method is bought with the store SDK
 * (store_product_id); every other one by creating an order.
 */
export interface PaymentMethod {
  code: string;
  name: string;
  group: PaymentMethodGroup;
  /** The method's logo; without one the app shows an icon for its group. */
  icon_url: string | null;
  store_product_id?: string;
}

export type OrderStatus = 'pending' | 'paid' | 'failed' | 'expired' | 'canceled' | 'refunded';

/** What was ordered, as it was when ordering. */
export interface OrderProduct {
  code: string;
  name: string;
  kind: ProductKind;
  plan_name?: string;
  days?: number;
  item_type?: ConsumableType;
  amount?: number;
}

/** What the user needs to pay a pending order; which fields are set depends on the method. */
export interface Checkout {
  redirect_url?: string;
  qr_string?: string;
  qr_image_url?: string;
  va_number?: string;
  bank?: string;
  biller_code?: string;
  bill_key?: string;
  deeplink?: string;
}

export interface Order {
  id: string;
  number: string;
  status: OrderStatus;
  product: OrderProduct;
  amount: number;
  /** The remaining worth of an earlier pass taken off the price (an upgrade). */
  credit?: number;
  /** How many days of the plan it gives, when that differs from the product's (an upgrade). */
  days?: number;
  currency: string;
  method: string;
  checkout?: Checkout;
  expires_at?: string;
  paid_at?: string;
  failure_reason?: string;
  created_at: string;
}

export interface CreateOrderInput {
  product: string;
  /** Left out when nothing is to pay (an upgrade the credit covers). */
  method?: string;
}

export type QuoteKind = 'new' | 'extend' | 'upgrade';

/** GET /payments/quote: what buying a product costs now, given the plan the user has. */
export interface Quote {
  product: string;
  kind: QuoteKind;
  price: number;
  credit: number;
  pay: number;
  currency: string;
  days: number;
  /** When the plan ends after buying. */
  until?: string;
  /** The credit covered the whole price and became days. */
  converted: boolean;
  current_plan?: string;
  current_ends?: string;
  /** In the apps: the days of this plan what is left of a web pass or promo is kept as, after each store period. */
  carried_days?: number;
}

/** Why a purchase is refused because of the plan the user has (409 errors.code). */
export type PurchaseRule = 'store_renews' | 'store_upgrade' | 'lower_plan' | 'upgrade_length' | 'upgrade_pending';
