import { PlanOffer, Product, SubscriptionInfo } from '../../../shared/types/monetization';
import {
  extendOptions,
  manageUrl,
  renewalText,
  sourceText,
  subscriptionLine,
  upgradeOptions,
} from '../subscription';

const NOW = new Date('2026-12-01T10:00:00').getTime();
const inDays = (d: number) => new Date(NOW + d * 24 * 60 * 60 * 1000).toISOString();

const sub = (over: Partial<SubscriptionInfo> = {}): SubscriptionInfo => ({
  plan_name: 'Premium',
  plan_rank: 2,
  started_at: inDays(-10),
  ends_at: inDays(20),
  source: 'paid',
  renews: false,
  period_days: 30,
  product: 'premium_1m',
  ...over,
});

const product = (code: string, days: number, price: number): Product => ({ code, name: code, kind: 'subscription', days, price, currency: 'IDR' });
const plan = (name: string, rank: number, monthly: number): PlanOffer => ({
  id: name,
  name,
  rank,
  features: [],
  products: [product(`${name}_1m`, 30, monthly), product(`${name}_1y`, 365, monthly * 12)],
});
const PLANS = [plan('plus', 1, 10000), plan('premium', 2, 20000), plan('ultimate', 3, 30000)];

describe('subscriptionLine', () => {
  it('says when a store subscription renews', () => {
    expect(subscriptionLine(sub({ store: 'ios', renews: true }), NOW)).toEqual({ tone: 'renews', text: expect.stringMatching(/^Renews \d+ \w{3} 2026$/) });
  });
  it('says until when one that does not renew runs', () => {
    expect(subscriptionLine(sub(), NOW).tone).toBe('active');
    expect(subscriptionLine(sub(), NOW).text).toMatch(/^Active until /);
  });
  it('warns when it ends in three days or less', () => {
    expect(subscriptionLine(sub({ ends_at: inDays(2) }), NOW).text).toMatch(/^Ends in 2 days · /);
    expect(subscriptionLine(sub({ ends_at: inDays(3) }), NOW).tone).toBe('soon');
    expect(subscriptionLine(sub({ ends_at: inDays(0.5) }), NOW).text).toMatch(/^Ends today/);
    expect(subscriptionLine(sub({ ends_at: inDays(4) }), NOW).tone).toBe('active');
  });
  it('never warns about one that renews', () => {
    expect(subscriptionLine(sub({ store: 'android', renews: true, ends_at: inDays(1) }), NOW).tone).toBe('renews');
  });
});

describe('where it comes from', () => {
  it('names the store, the pass, a promo or an admin', () => {
    expect(sourceText(sub({ store: 'ios' }))).toBe('App Store');
    expect(sourceText(sub())).toBe('A 1 month pass (web)');
    expect(sourceText(sub({ source: 'promo', period_days: undefined }))).toBe('A promo code');
    expect(sourceText(sub({ source: 'admin', period_days: undefined }))).toBe('Given by Swipee');
  });
  it('says whether it renews', () => {
    expect(renewalText(sub({ store: 'android', renews: true }))).toBe('On, monthly');
    expect(renewalText(sub({ store: 'android', renews: false }))).toBe('Off');
    expect(renewalText(sub())).toBe('None');
  });
  it('links to the store page that manages it', () => {
    expect(manageUrl('ios')).toContain('apps.apple.com');
    expect(manageUrl('android', 'premium_1m')).toBe('https://play.google.com/store/account/subscriptions?sku=premium_1m');
  });
});

describe('what can be bought', () => {
  it('extends with the same plan, any length', () => {
    expect(extendOptions(PLANS, sub()).map((p) => p.code)).toEqual(['premium_1m', 'premium_1y']);
  });
  it('upgrades a paid pass to a higher plan of the same length only', () => {
    expect(upgradeOptions(PLANS, sub()).map((o) => o.product.code)).toEqual(['ultimate_1m']);
    expect(upgradeOptions(PLANS, sub({ period_days: 365 })).map((o) => o.product.code)).toEqual(['ultimate_1y']);
  });
  it('upgrades a free plan to any length', () => {
    const free = sub({ source: 'promo', plan_name: 'Plus', plan_rank: 1, period_days: undefined });
    expect(upgradeOptions(PLANS, free).map((o) => o.product.code)).toEqual(['premium_1m', 'premium_1y', 'ultimate_1m', 'ultimate_1y']);
  });
  it('offers nothing higher than the top plan', () => {
    expect(upgradeOptions(PLANS, sub({ plan_rank: 3 }))).toEqual([]);
  });
});
