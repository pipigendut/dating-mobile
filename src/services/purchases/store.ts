import { Platform } from 'react-native';
import Purchases, { PRODUCT_CATEGORY, PURCHASES_ERROR_CODE, PurchasesError } from 'react-native-purchases';

import { ProductKind, StoreOutcome, StoreProduct, StoreState } from './types';

/**
 * Buying in the App Store and Google Play, through RevenueCat. The rest of
 * the app uses only this module, so the store SDK can be replaced here.
 * The RevenueCat user is our user id: RevenueCat's webhooks tell the backend
 * who bought what.
 */

const API_KEY =
  Platform.OS === 'ios' ? process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY : process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY;

export const storeState: StoreState = API_KEY
  ? { available: true, name: Platform.OS === 'ios' ? 'App Store' : 'Google Play' }
  : { available: false, reason: "Buying in the app isn't set up in this version." };

let configured = false;
let currentUser: string | null = null;
let queue: Promise<unknown> = Promise.resolve();

/** Runs store calls one after another, so a purchase never runs before the user is identified. */
function serial<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(task, task);
  queue = run.catch(() => undefined);
  return run;
}

/** Tells the store who is signed in (null: nobody). Call on every change. */
export function identify(userId: string | null): Promise<void> {
  return serial(async () => {
    if (!API_KEY || userId === currentUser) return;
    if (!configured) {
      if (!userId) return;
      Purchases.configure({ apiKey: API_KEY, appUserID: userId });
      configured = true;
    } else if (userId) {
      await Purchases.logIn(userId);
    } else if (!(await Purchases.isAnonymous())) {
      await Purchases.logOut();
    }
    currentUser = userId;
  });
}

function signedIn() {
  if (!configured || !currentUser) throw new Error('Sign in to buy in the store.');
}

const category = (kind: ProductKind) =>
  kind === 'subscription' ? PRODUCT_CATEGORY.SUBSCRIPTION : PRODUCT_CATEGORY.NON_SUBSCRIPTION;

/** The store's products with these ids; an id the store does not sell is left out. */
export function storeProducts(ids: string[], kind: ProductKind): Promise<StoreProduct[]> {
  return serial(async () => {
    signedIn();
    const products = await Purchases.getProducts(ids, category(kind));
    return products.map((p) => ({
      id: p.identifier,
      priceText: p.priceString,
      price: p.price,
      currency: p.currencyCode,
      pricePerMonthText: p.pricePerMonthString,
    }));
  });
}

/** Opens the store's purchase sheet for a product. Cancelling it is an outcome, not an error. */
export function buyInStore(id: string, kind: ProductKind): Promise<StoreOutcome> {
  return serial(async () => {
    signedIn();
    const [product] = await Purchases.getProducts([id], category(kind));
    if (!product) throw new Error("The store doesn't sell this right now.");
    try {
      await Purchases.purchaseStoreProduct(product);
      return 'purchased';
    } catch (e) {
      const code = (e as PurchasesError | undefined)?.code;
      if (code === PURCHASES_ERROR_CODE.PURCHASE_CANCELLED_ERROR) return 'cancelled';
      if (code === PURCHASES_ERROR_CODE.PAYMENT_PENDING_ERROR) return 'pending';
      throw e;
    }
  });
}

/** Asks the store again for the user's purchases (a new phone, a reinstall). */
export function restoreStorePurchases(): Promise<void> {
  return serial(async () => {
    signedIn();
    await Purchases.restorePurchases();
  });
}
