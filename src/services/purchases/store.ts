import { Platform } from 'react-native';
import Purchases, {
  PRODUCT_CATEGORY,
  PURCHASES_ERROR_CODE,
  PurchasesError,
  STORE_REPLACEMENT_MODE,
  StoreProductChangeInfo,
} from 'react-native-purchases';

import { PlanChange, ProductKind, StoreOutcome, StoreProduct, StoreState } from './types';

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

// How Google Play replaces the running subscription: a higher plan now,
// charged only the difference for the rest of the period; the same plan for
// another length now, the time left credited; a lower plan when the running
// one ends, so nothing paid for is lost.
const REPLACEMENT: Record<PlanChange, STORE_REPLACEMENT_MODE> = {
  upgrade: STORE_REPLACEMENT_MODE.CHARGE_PRORATED_PRICE,
  crossgrade: STORE_REPLACEMENT_MODE.WITH_TIME_PRORATION,
  downgrade: STORE_REPLACEMENT_MODE.DEFERRED,
};

/** Google Play ids carry the base plan ("plus_1m:monthly"); the product id is before it. */
const playId = (id: string) => id.split(':')[0];

/**
 * On Google Play, the user's running subscription that a new one replaces.
 * Without it Play starts a second subscription and bills both.
 */
async function playChange(id: string, change: PlanChange): Promise<StoreProductChangeInfo | null> {
  if (Platform.OS !== 'android') return null;
  const info = await Purchases.getCustomerInfo();
  const running = info.activeSubscriptions.map(playId).find((old) => old !== playId(id));
  return running ? { oldProductIdentifier: running, replacementMode: REPLACEMENT[change] } : null;
}

/**
 * Opens the store's purchase sheet for a product. Cancelling it is an
 * outcome, not an error. `change`: a subscription bought while another runs.
 */
export function buyInStore(id: string, kind: ProductKind, change?: PlanChange): Promise<StoreOutcome> {
  return serial(async () => {
    signedIn();
    const [product] = await Purchases.getProducts([id], category(kind));
    if (!product) throw new Error("The store doesn't sell this right now.");
    const replace = kind === 'subscription' && change ? await playChange(id, change) : null;
    try {
      await Purchases.purchaseStoreProduct(product, replace);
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
