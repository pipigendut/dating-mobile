import { newPaidOrder, waitForStoreOrder } from '../confirm';
import { Order, OrderStatus } from '../../../shared/types/payment';

const order = (id: string, code: string, status: OrderStatus = 'paid'): Order => ({
  id, number: id, status, amount: 1, currency: 'IDR', method: 'app_store', created_at: '2026-11-28T10:00:00Z',
  product: { code, name: code, kind: 'subscription', plan_name: 'Premium', days: 30 },
});

describe('newPaidOrder', () => {
  it('finds a paid order for the product that was not there before', () => {
    const known = new Set(['old']);
    expect(newPaidOrder([order('old', 'premium_1m')], 'premium_1m', known)).toBeUndefined();
    expect(newPaidOrder([order('n', 'boost_5')], 'premium_1m', known)).toBeUndefined();
    expect(newPaidOrder([order('n', 'premium_1m', 'pending')], 'premium_1m', known)).toBeUndefined();
    expect(newPaidOrder([order('n', 'premium_1m'), order('old', 'premium_1m')], 'premium_1m', known)?.id).toBe('n');
  });
});

describe('waitForStoreOrder', () => {
  const sleep = jest.fn(async () => undefined);

  it('stops as soon as the backend has the purchase', async () => {
    const latestOrders = jest
      .fn()
      .mockResolvedValueOnce([])
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce([order('n', 'premium_1m')]);
    await expect(waitForStoreOrder({ productCode: 'premium_1m', known: new Set(), latestOrders, sleep })).resolves.toBe(true);
    expect(latestOrders).toHaveBeenCalledTimes(3);
  });

  it('gives up after the last attempt', async () => {
    const latestOrders = jest.fn().mockResolvedValue([]);
    await expect(waitForStoreOrder({ productCode: 'premium_1m', known: new Set(), latestOrders, attempts: 4, sleep })).resolves.toBe(false);
    expect(latestOrders).toHaveBeenCalledTimes(4);
  });
});
