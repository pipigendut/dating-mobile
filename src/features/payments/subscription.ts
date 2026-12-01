import { PlanOffer, Product, StorePlatform, SubscriptionInfo } from '../../shared/types/monetization';
import { PurchaseRule } from '../../shared/types/payment';
import { dayMonth, durationText, fullDate, plural } from './format';

/**
 * What the user is told about their subscription: until when it runs,
 * whether and when it renews, and what they can do about it. Only a store
 * subscription renews; a web pass, a promo or an admin grant runs out.
 */

const DAY_MS = 24 * 60 * 60 * 1000;
/** From this many days left, a subscription that does not renew is said to end soon. */
export const ENDS_SOON_DAYS = 3;

export const storeName = (store: StorePlatform) => (store === 'ios' ? 'App Store' : 'Google Play');

/** Where the user manages (cancels, turns back on) a store subscription. */
export function manageUrl(store: StorePlatform, storeProductId?: string): string {
  if (store === 'ios') return 'https://apps.apple.com/account/subscriptions';
  return storeProductId
    ? `https://play.google.com/store/account/subscriptions?sku=${encodeURIComponent(storeProductId)}`
    : 'https://play.google.com/store/account/subscriptions';
}

export type SubscriptionTone = 'renews' | 'active' | 'soon';

/** The one line that says where a subscription stands: "Renews 30 Dec 2026", "Active until …", "Ends in 2 days · 3 Dec". */
export function subscriptionLine(sub: SubscriptionInfo, now = Date.now()): { tone: SubscriptionTone; text: string } {
  if (sub.renews) return { tone: 'renews', text: `Renews ${fullDate(sub.ends_at)}` };
  const left = new Date(sub.ends_at).getTime() - now;
  if (left < DAY_MS) return { tone: 'soon', text: `Ends today · ${dayMonth(sub.ends_at)}` };
  const days = Math.ceil(left / DAY_MS);
  if (days <= ENDS_SOON_DAYS) return { tone: 'soon', text: `Ends in ${plural(days, 'day', 'days')} · ${dayMonth(sub.ends_at)}` };
  return { tone: 'active', text: `Active until ${fullDate(sub.ends_at)}` };
}

/** Where the subscription comes from: "App Store", "A 1-month pass (web)", "A promo code", "Given by Swipee". */
export function sourceText(sub: SubscriptionInfo): string {
  if (sub.store) return storeName(sub.store);
  if (sub.source === 'promo') return 'A promo code';
  if (sub.source === 'admin') return 'Given by Swipee';
  return sub.period_days ? `A ${durationText(sub.period_days)} pass (web)` : 'A pass (web)';
}

/** The renewal, in words: "On, monthly", "Off", "None". */
export function renewalText(sub: SubscriptionInfo): string {
  if (!sub.store) return 'None';
  if (!sub.renews) return 'Off';
  if (sub.period_days === 30) return 'On, monthly';
  if (sub.period_days === 365) return 'On, yearly';
  return 'On';
}

/** What happens next, and how to change it, in a sentence or two. */
export function subscriptionNote(sub: SubscriptionInfo): string {
  const end = fullDate(sub.ends_at);
  if (sub.store) {
    const store = storeName(sub.store);
    return sub.renews
      ? `Renewal, cancelling and refunds are handled by ${store}. Cancel at least 24 hours before ${end} to stop the next charge; you keep ${sub.plan_name} until then.`
      : `You turned renewal off. ${sub.plan_name} stays until ${end}, then your account goes back to free.`;
  }
  const how = sub.source === 'paid' ? 'Paid once' : 'Free';
  return `${how}, so nothing renews and you are never charged again. Extending adds days after ${end}; upgrading starts the higher plan now, with what is left of this one counted.`;
}

/** The products that extend the plan the user has (the same plan, any length). */
export function extendOptions(plans: PlanOffer[], sub: SubscriptionInfo): Product[] {
  return plans.find((p) => p.rank === sub.plan_rank)?.products ?? [];
}

/**
 * The products that upgrade it: a higher plan, to the same length as a paid
 * pass (a month to a month, a year to a year); any length from a promo or an
 * admin grant, which has no price to count.
 */
export function upgradeOptions(plans: PlanOffer[], sub: SubscriptionInfo): { plan: PlanOffer; product: Product }[] {
  const sameLength = sub.source === 'paid' && !!sub.period_days;
  return plans
    .filter((plan) => plan.rank > sub.plan_rank)
    .flatMap((plan) =>
      plan.products
        .filter((product) => !sameLength || product.days === sub.period_days)
        .map((product) => ({ plan, product })),
    );
}

/** Why the user's plan rules out a purchase, in words. */
export function purchaseRuleText(rule: PurchaseRule): string {
  switch (rule) {
    case 'store_renews':
      return 'Your subscription renews through the App Store or Google Play. Change or cancel it there, so you are not billed twice.';
    case 'store_upgrade':
      return 'Upgrade in the app you subscribed in: that subscription is billed by its store.';
    case 'lower_plan':
      return 'You already have a higher plan. It keeps running until it ends; you can buy this one after that.';
    case 'upgrade_length':
      return 'Upgrade to the same length as your current pass: a month to a month, a year to a year.';
    case 'upgrade_pending':
      return 'An upgrade payment of yours is still open. Pay it, or let it expire, first.';
  }
}
