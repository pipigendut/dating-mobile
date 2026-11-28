import { Order } from '../../shared/types/payment';

/** How often, and how many times, the backend is asked whether it has heard of a store purchase. */
export const CONFIRM_DELAY_MS = 3000;
export const CONFIRM_ATTEMPTS = 10;

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** A paid order for the product that was not there before the purchase. */
export function newPaidOrder(orders: Order[], productCode: string, known: Set<string>): Order | undefined {
  return orders.find((o) => !known.has(o.id) && o.product.code === productCode && o.status === 'paid');
}

/**
 * Waits until the backend shows a store purchase as a paid order: the store
 * tells it by webhook, usually within seconds. False when it has not after
 * the last attempt.
 */
export async function waitForStoreOrder({
  productCode,
  known,
  latestOrders,
  attempts = CONFIRM_ATTEMPTS,
  delayMs = CONFIRM_DELAY_MS,
  sleep = wait,
}: {
  productCode: string;
  /** The ids of the orders seen before buying. */
  known: Set<string>;
  latestOrders: () => Promise<Order[]>;
  attempts?: number;
  delayMs?: number;
  sleep?: (ms: number) => Promise<void>;
}): Promise<boolean> {
  for (let i = 0; i < attempts; i++) {
    await sleep(delayMs);
    try {
      if (newPaidOrder(await latestOrders(), productCode, known)) return true;
    } catch {
      // A failed check is retried with the next attempt.
    }
  }
  return false;
}
