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
  method: string;
}
