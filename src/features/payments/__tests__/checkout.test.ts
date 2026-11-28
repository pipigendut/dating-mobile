import { bankName, groupDigits, howToPay, methodSections, payView } from '../checkout';
import { isPhoneUserAgent } from '../device';
import { Checkout, Order, PaymentMethod } from '../../../shared/types/payment';

jest.mock('react-native', () => ({ Platform: { OS: 'web' }, Linking: { openURL: jest.fn() } }));

const order = (checkout?: Checkout): Order => ({
  id: 'o1', number: 'SWP-1', status: 'pending', amount: 499000, currency: 'IDR', method: 'qris',
  created_at: '2026-11-28T10:00:00Z', checkout,
  product: { code: 'premium_1y', name: 'Premium', kind: 'subscription', plan_name: 'Premium', days: 365 },
});

describe('payView', () => {
  it('shows a QRIS code', () => {
    expect(payView(order({ qr_string: '000201', qr_image_url: 'https://qr' }), false)).toEqual({ kind: 'qr', image: 'https://qr' });
  });

  it('opens an e-wallet on a phone and shows its code on a computer', () => {
    const gopay = order({ qr_image_url: 'https://qr', deeplink: 'https://pay/gopay' });
    expect(payView(gopay, true)).toEqual({ kind: 'wallet', deeplink: 'https://pay/gopay' });
    expect(payView(gopay, false)).toEqual({ kind: 'wallet_qr', image: 'https://qr' });
    // ShopeePay has no code to scan: its link on a computer too.
    expect(payView(order({ deeplink: 'https://pay/shopee' }), false)).toEqual({ kind: 'wallet', deeplink: 'https://pay/shopee' });
  });

  it('shows a virtual account and a Mandiri bill', () => {
    expect(payView(order({ bank: 'bca', va_number: '12345' }), true)).toEqual({ kind: 'va', bank: 'bca', number: '12345' });
    expect(payView(order({ bank: 'mandiri', biller_code: '70012', bill_key: '990' }), true))
      .toEqual({ kind: 'bill', billerCode: '70012', billKey: '990' });
  });

  it('sends cards to the payment page', () => {
    expect(payView(order({ redirect_url: 'https://snap' }), true)).toEqual({ kind: 'redirect', url: 'https://snap' });
  });

  it('is null without anything to pay with', () => {
    expect(payView(order(), true)).toBeNull();
    expect(payView(order({}), true)).toBeNull();
  });
});

describe('bank details', () => {
  it('names banks and groups long numbers', () => {
    expect(bankName('bca')).toBe('BCA');
    expect(bankName('cimb')).toBe('CIMB');
    expect(groupDigits('8277081234567890')).toBe('8277 0812 3456 7890');
    expect(groupDigits('70012')).toBe('7001 2');
  });

  it('explains how to pay in the bank app', () => {
    expect(howToPay({ kind: 'va', bank: 'bca', number: '1' }).title).toBe('How to pay with BCA mobile');
    expect(howToPay({ kind: 'va', bank: 'cimb', number: '1' }).title).toBe('How to pay');
    const bill = howToPay({ kind: 'bill', billerCode: '70012', billKey: '9' });
    expect(bill.title).toBe("How to pay with Livin'");
    expect(bill.steps[1]).toContain('70012');
  });
});

describe('methodSections', () => {
  const m = (code: string, group: PaymentMethod['group']): PaymentMethod => ({ code, name: code, group, icon_url: null });

  it('groups methods in the order the server lists them', () => {
    const sections = methodSections([m('qris', 'qris'), m('gopay', 'ewallet'), m('va_bca', 'va'), m('shopeepay', 'ewallet')]);
    expect(sections.map((s) => [s.title, s.methods.map((x) => x.code)])).toEqual([
      ['QRIS', ['qris']],
      ['E-wallet', ['gopay', 'shopeepay']],
      ['Bank transfer (virtual account)', ['va_bca']],
    ]);
  });
});

describe('isPhoneUserAgent', () => {
  it('tells phones from computers', () => {
    expect(isPhoneUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Mobile/15E148', 5)).toBe(true);
    expect(isPhoneUserAgent('Mozilla/5.0 (Linux; Android 15) Mobile Safari/537.36', 5)).toBe(true);
    expect(isPhoneUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/605.1.15', 5)).toBe(true);
    expect(isPhoneUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/605.1.15', 0)).toBe(false);
    expect(isPhoneUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130.0', 0)).toBe(false);
  });
});
