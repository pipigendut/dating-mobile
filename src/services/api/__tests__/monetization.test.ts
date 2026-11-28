import { consumablesOf, durationLabel, plansOf } from '../monetization';
import { Catalog, Product } from '../../../shared/types/monetization';

jest.mock('../../../lib/api', () => ({ __esModule: true, default: {}, basicApiV1: {} }));

const plan = (code: string, days: number, price: number): Product =>
  ({ code, name: code, kind: 'subscription', days, price, currency: 'IDR' });
const pack = (code: string, item_type: 'boost' | 'crush', amount: number, price: number): Product =>
  ({ code, name: code, kind: 'consumable', item_type, amount, price, currency: 'IDR' });

// The shape GET /products returns.
const catalog: Catalog = {
  plans: [
    { id: 'p1', name: 'Plus', rank: 1, features: [], products: [plan('plus_1y', 365, 249000), plan('plus_1m', 30, 29000)] },
    {
      id: 'p2', name: 'Premium', rank: 2,
      features: [{ feature_key: 'see_likes', display_title: 'See who likes you', category: 'Likes', icon: 'Eye', is_consumable: false, amount: 0 }],
      products: [plan('premium_1m', 30, 59000)],
    },
  ],
  consumables: [pack('boost_10', 'boost', 10, 129000), pack('crush_5', 'crush', 5, 29000), pack('boost_1', 'boost', 1, 19000), pack('boost_5', 'boost', 5, 75000)],
};

describe('plansOf', () => {
  it('keeps the plans in the server order and sells each shortest first', () => {
    const plans = plansOf(catalog);
    expect(plans.map((p) => p.name)).toEqual(['Plus', 'Premium']);
    expect(plans[0].products.map((p) => p.code)).toEqual(['plus_1m', 'plus_1y']);
    expect(plans[1].features[0].feature_key).toBe('see_likes');
  });

  it('does not reorder the cached catalog', () => {
    plansOf(catalog);
    expect(catalog.plans[0].products[0].code).toBe('plus_1y');
  });
});

describe('consumablesOf', () => {
  it('picks one kind of pack, smallest first', () => {
    expect(consumablesOf(catalog, 'boost').map((p) => p.code)).toEqual(['boost_1', 'boost_5', 'boost_10']);
    expect(consumablesOf(catalog, 'crush').map((p) => p.code)).toEqual(['crush_5']);
  });

  it('is empty when nothing of that kind is for sale', () => {
    expect(consumablesOf({ plans: [], consumables: [] }, 'boost')).toEqual([]);
  });
});

describe('durationLabel', () => {
  it('names the usual lengths', () => {
    expect(durationLabel(7)).toBe('week');
    expect(durationLabel(30)).toBe('month');
    expect(durationLabel(365)).toBe('year');
    expect(durationLabel(90)).toBe('3 months');
  });

  it('counts other lengths in days', () => {
    expect(durationLabel(1)).toBe('day');
    expect(durationLabel(14)).toBe('14 days');
  });
});
