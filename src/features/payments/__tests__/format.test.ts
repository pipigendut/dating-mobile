import {
  byMonth, durationText, formatCountdown, formatMoney, methodLabel, perPeriod, productTitle, renewsText, savingPercent,
} from '../format';
import { Order } from '../../../shared/types/payment';

describe('formatMoney', () => {
  it('writes rupiah the Indonesian way', () => {
    expect(formatMoney(20000, 'IDR')).toBe('Rp 20.000');
    expect(formatMoney(499000, 'IDR')).toBe('Rp 499.000');
    expect(formatMoney(1250000, 'IDR')).toBe('Rp 1.250.000');
    expect(formatMoney(900, 'IDR')).toBe('Rp 900');
    expect(formatMoney(41583.33, 'IDR')).toBe('Rp 41.583');
  });

  it('keeps cents for other currencies', () => {
    expect(formatMoney(4.99, 'USD')).toBe('USD 4,99');
    expect(formatMoney(1200, 'USD')).toBe('USD 1.200');
  });
});

describe('formatCountdown', () => {
  it('shows minutes and seconds under an hour', () => {
    expect(formatCountdown(14 * 60_000 + 52_000)).toBe('14:52');
    expect(formatCountdown(65_000)).toBe('1:05');
  });

  it('adds hours from an hour up', () => {
    expect(formatCountdown(23 * 3_600_000 + 59 * 60_000 + 10_000)).toBe('23:59:10');
    expect(formatCountdown(3_600_000)).toBe('1:00:00');
  });

  it('rounds a part second up and stops at zero', () => {
    expect(formatCountdown(59_001)).toBe('1:00');
    expect(formatCountdown(0)).toBe('0:00');
    expect(formatCountdown(-5000)).toBe('0:00');
  });
});

describe('durations', () => {
  it('names lengths of time', () => {
    expect(durationText(30)).toBe('1 month');
    expect(durationText(90)).toBe('3 months');
    expect(durationText(365)).toBe('1 year');
    expect(durationText(7)).toBe('1 week');
    expect(durationText(45)).toBe('45 days');
  });

  it('says how a store subscription renews', () => {
    expect(renewsText(30)).toBe('Renews monthly');
    expect(renewsText(365)).toBe('Renews yearly');
    expect(renewsText(90)).toBe('Renews every 3 months');
    expect(perPeriod(30)).toBe('/mo');
    expect(perPeriod(365)).toBe('/yr');
    expect(perPeriod(90)).toBe('');
  });
});

describe('productTitle', () => {
  it('names plans by plan and length, packs by amount', () => {
    expect(productTitle({ name: 'x', kind: 'subscription', plan_name: 'Premium', days: 365 })).toBe('Premium, 1 year');
    expect(productTitle({ name: 'x', kind: 'consumable', item_type: 'boost', amount: 5 })).toBe('5 Boosts');
    expect(productTitle({ name: 'x', kind: 'consumable', item_type: 'crush', amount: 1 })).toBe('1 Crush');
    expect(productTitle({ name: 'Gift', kind: 'subscription' })).toBe('Gift');
  });
});

describe('methodLabel', () => {
  it('names known methods and reads others as their code', () => {
    expect(methodLabel('va_bca')).toBe('BCA virtual account');
    expect(methodLabel('app_store')).toBe('App Store');
    expect(methodLabel('new_wallet')).toBe('new wallet');
  });
});

describe('savingPercent', () => {
  it('compares the price per unit with the base option', () => {
    expect(savingPercent({ price: 59000, units: 30 }, { price: 499000, units: 365 })).toBe(30);
    expect(savingPercent({ price: 19000, units: 1 }, { price: 129000, units: 10 })).toBe(32);
  });

  it('is 0 when it saves under 5% or nothing', () => {
    expect(savingPercent({ price: 100, units: 1 }, { price: 97, units: 1 })).toBe(0);
    expect(savingPercent({ price: 100, units: 1 }, { price: 100, units: 1 })).toBe(0);
    expect(savingPercent({ price: 0, units: 1 }, { price: 100, units: 1 })).toBe(0);
  });
});

describe('byMonth', () => {
  const order = (id: string, created_at: string): Order => ({
    id, number: id, status: 'paid', amount: 1, currency: 'IDR', method: 'qris', created_at,
    product: { code: 'c', name: 'c', kind: 'consumable', item_type: 'boost', amount: 1 },
  });

  it('puts orders under their month, keeping their order', () => {
    const sections = byMonth([order('a', '2026-11-28T10:00:00'), order('b', '2026-11-02T10:00:00'), order('c', '2026-10-14T10:00:00')]);
    expect(sections.map((s) => [s.title, s.data.map((o) => o.id)])).toEqual([
      ['November 2026', ['a', 'b']],
      ['October 2026', ['c']],
    ]);
  });
});
