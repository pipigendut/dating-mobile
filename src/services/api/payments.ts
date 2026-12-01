import { QueryClient, useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import apiClient from '../../lib/api';
import { useUserStore } from '../../store/useUserStore';
import { CreateOrderInput, Order, PaymentMethod, PurchaseRule, Quote } from '../../shared/types/payment';
import { boostKeys } from './boost';
import { monetizationKeys } from './monetization';
import { nextPageOf, Page } from './page';

export const paymentKeys = {
  all: ['payments'] as const,
  methods: (product: string) => [...paymentKeys.all, 'methods', product] as const,
  orders: () => [...paymentKeys.all, 'orders'] as const,
  order: (id: string) => [...paymentKeys.all, 'order', id] as const,
  quote: (product: string) => [...paymentKeys.all, 'quote', product] as const,
};

/** How often a pending order is checked while it is on screen. */
export const ORDER_POLL_MS = 3000;
export const ORDERS_PAGE_SIZE = 20;

export const paymentsApi = {
  methods: async (product: string) =>
    (await apiClient.get<PaymentMethod[]>('/payments/methods', { params: { product } })).data,
  quote: async (product: string) => (await apiClient.get<Quote>('/payments/quote', { params: { product } })).data,
  createOrder: async (input: CreateOrderInput) => (await apiClient.post<Order>('/payments/orders', input)).data,
  order: async (id: string) => (await apiClient.get<Order>(`/payments/orders/${id}`)).data,
  orders: async (page: number) =>
    (await apiClient.get<Page<Order>>('/payments/orders', { params: { page, page_size: ORDERS_PAGE_SIZE } })).data,
};

/** Keep checking an order until it is no longer pending. */
export function orderRefetchInterval(order: Order | undefined): number | false {
  return order?.status === 'pending' ? ORDER_POLL_MS : false;
}

/** True when an order was just seen to go from pending to paid. */
export function becamePaid(before: Order | undefined, after: Order): boolean {
  return before?.status === 'pending' && after.status === 'paid';
}

/** Reloads what the user has (plan, Boosts, Crushes) and their orders after a payment. */
export function refreshAfterPayment(queryClient: QueryClient) {
  queryClient.invalidateQueries({ queryKey: monetizationKeys.status() });
  queryClient.invalidateQueries({ queryKey: boostKeys.availability() });
  queryClient.invalidateQueries({ queryKey: paymentKeys.orders() });
  useUserStore.getState().refreshUser();
}

/** The ways to pay for a product on this platform (from the X-Client-Platform header). */
export const usePaymentMethods = (product: string | undefined) =>
  useQuery({
    queryKey: paymentKeys.methods(product ?? ''),
    queryFn: () => paymentsApi.methods(product!),
    enabled: !!product,
  });

/** Why the user's plan rules out buying something (a 409 with errors.code), if that is the error. */
export function purchaseRule(err: unknown): PurchaseRule | undefined {
  const res = (err as { response?: { status?: number; data?: { errors?: { code?: string } } } })?.response;
  return res?.status === 409 ? (res.data?.errors?.code as PurchaseRule | undefined) : undefined;
}

/**
 * What buying a product costs now, given the user's plan: extending it, or
 * upgrading with what is left of it taken off the price. Always fresh.
 */
export const useQuote = (product: string | undefined) =>
  useQuery({
    queryKey: paymentKeys.quote(product ?? ''),
    queryFn: () => paymentsApi.quote(product!),
    enabled: !!product,
    staleTime: 0,
    retry: (count, err) => !purchaseRule(err) && count < 2,
  });

/** Orders a product to pay with a web method; the order carries the checkout. */
export const useCreateOrder = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: paymentsApi.createOrder,
    onSuccess: (order) => {
      queryClient.setQueryData(paymentKeys.order(order.id), order);
      queryClient.invalidateQueries({ queryKey: paymentKeys.orders() });
      queryClient.invalidateQueries({ queryKey: [...paymentKeys.all, 'quote'] });
      // Nothing to pay (an upgrade the credit covers): it is already paid.
      if (order.status === 'paid') refreshAfterPayment(queryClient);
    },
  });
};

/** One order, checked every few seconds while it is pending. Paying it refreshes what the user has. */
export const useOrder = (id: string | undefined) => {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: paymentKeys.order(id ?? ''),
    queryFn: async () => {
      const before = queryClient.getQueryData<Order>(paymentKeys.order(id!));
      const order = await paymentsApi.order(id!);
      if (becamePaid(before, order)) refreshAfterPayment(queryClient);
      return order;
    },
    enabled: !!id,
    refetchInterval: (query) => orderRefetchInterval(query.state.data),
  });
};

/** The user's orders, newest first, page by page (fetchNextPage loads more). */
export const useOrders = () => {
  const query = useInfiniteQuery({
    queryKey: paymentKeys.orders(),
    queryFn: ({ pageParam }) => paymentsApi.orders(pageParam),
    initialPageParam: 1,
    getNextPageParam: nextPageOf,
  });
  const orders = query.data?.pages.flatMap((p) => p.items) ?? [];
  return { ...query, orders };
};
