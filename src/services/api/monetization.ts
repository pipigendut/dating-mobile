import { useQuery } from '@tanstack/react-query';
import apiClient, { basicApiV1 } from '../../lib/api';
import { Catalog, ConsumableType, MonetizationStatus, PlanOffer, Product } from '../../shared/types/monetization';

export const monetizationKeys = {
  all: ['monetization'] as const,
  products: () => [...monetizationKeys.all, 'products'] as const,
  status: () => [...monetizationKeys.all, 'status'] as const,
};

const STALE_TIME = 1000 * 60 * 5; // 5 minutes

const byDays = (a: Product, b: Product) => (a.days ?? 0) - (b.days ?? 0);

/** The plans, in the server's order (by rank), each sold shortest first. */
export function plansOf(catalog: Catalog): PlanOffer[] {
  return catalog.plans.map((plan) => ({ ...plan, products: [...plan.products].sort(byDays) }));
}

/** The packs of one consumable, smallest first. */
export function consumablesOf(catalog: Catalog, type: ConsumableType): Product[] {
  return catalog.consumables
    .filter((p) => p.item_type === type)
    .sort((a, b) => (a.amount ?? 0) - (b.amount ?? 0));
}

/** A product for sale, with the plan it sells days of. */
export interface ProductOffer {
  product: Product;
  plan?: PlanOffer;
}

/** The product with a code, from everything for sale. */
export function findProduct(catalog: Catalog, code: string): ProductOffer | undefined {
  for (const plan of catalog.plans) {
    const product = plan.products.find((p) => p.code === code);
    if (product) return { product, plan };
  }
  const product = catalog.consumables.find((p) => p.code === code);
  return product && { product };
}

const fetchProducts = async () => (await basicApiV1.get<Catalog>('/products')).data;

export const usePlans = () =>
  useQuery({ queryKey: monetizationKeys.products(), queryFn: fetchProducts, staleTime: STALE_TIME, select: plansOf });

export const useConsumables = (type: ConsumableType) =>
  useQuery({
    queryKey: monetizationKeys.products(),
    queryFn: fetchProducts,
    staleTime: STALE_TIME,
    select: (catalog: Catalog) => consumablesOf(catalog, type),
  });

export const useProduct = (code: string) =>
  useQuery({
    queryKey: monetizationKeys.products(),
    queryFn: fetchProducts,
    staleTime: STALE_TIME,
    select: (catalog: Catalog) => findProduct(catalog, code),
  });

export const useSubscriptionStatus = () => {
  return useQuery({
    queryKey: monetizationKeys.status(),
    queryFn: async () => {
      const response = await apiClient.get('/monetization/status');
      return response.data as MonetizationStatus;
    },
    staleTime: STALE_TIME,
  });
};
