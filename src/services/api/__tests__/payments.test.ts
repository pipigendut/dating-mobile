import { becamePaid, ORDER_POLL_MS, orderRefetchInterval, paymentsApi } from '../payments';
import { Order, OrderStatus } from '../../../shared/types/payment';

const mockGet = jest.fn(async (_url: string, _config?: unknown) => ({ data: {} }));
const mockPost = jest.fn(async (_url: string, _body: unknown) => ({ data: {} }));
jest.mock('../../../lib/api', () => ({
  __esModule: true,
  default: { get: (url: string, config?: unknown) => mockGet(url, config), post: (url: string, body: unknown) => mockPost(url, body) },
}));
jest.mock('../../../store/useUserStore', () => ({ useUserStore: { getState: () => ({ refreshUser: jest.fn() }) } }));

beforeEach(() => {
  mockGet.mockClear();
  mockPost.mockClear();
});

const order = (status: OrderStatus): Order => ({
  id: 'o1',
  number: 'SWP-20261128-K7Q2MX',
  status,
  product: { code: 'premium_1y', name: 'Premium, 1 year', kind: 'subscription', plan_name: 'Premium', days: 365 },
  amount: 499000,
  currency: 'IDR',
  method: 'qris',
  created_at: '2026-11-28T10:00:00Z',
});

describe('paymentsApi', () => {
  it('asks for the methods of one product', async () => {
    await paymentsApi.methods('premium_1m');
    expect(mockGet).toHaveBeenCalledWith('/payments/methods', { params: { product: 'premium_1m' } });
  });

  it('orders a product with a method', async () => {
    await paymentsApi.createOrder({ product: 'premium_1m', method: 'qris' });
    expect(mockPost).toHaveBeenCalledWith('/payments/orders', { product: 'premium_1m', method: 'qris' });
  });

  it('reads one order and a page of orders', async () => {
    await paymentsApi.order('o1');
    expect(mockGet).toHaveBeenCalledWith('/payments/orders/o1', undefined);
    await paymentsApi.orders(2);
    expect(mockGet).toHaveBeenCalledWith('/payments/orders', { params: { page: 2, page_size: 20 } });
  });
});

describe('orderRefetchInterval', () => {
  it('keeps checking a pending order', () => {
    expect(orderRefetchInterval(order('pending'))).toBe(ORDER_POLL_MS);
  });

  it('stops once the order is settled, and before it is loaded', () => {
    for (const s of ['paid', 'failed', 'expired', 'canceled', 'refunded'] as OrderStatus[]) {
      expect(orderRefetchInterval(order(s))).toBe(false);
    }
    expect(orderRefetchInterval(undefined)).toBe(false);
  });
});

describe('becamePaid', () => {
  it('is true only for a pending order that is now paid', () => {
    expect(becamePaid(order('pending'), order('paid'))).toBe(true);
    expect(becamePaid(undefined, order('paid'))).toBe(false);
    expect(becamePaid(order('paid'), order('paid'))).toBe(false);
    expect(becamePaid(order('pending'), order('expired'))).toBe(false);
  });
});
