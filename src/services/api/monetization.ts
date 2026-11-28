import { useQuery } from '@tanstack/react-query';
import apiClient, { basicApiV1 } from '../../lib/api';
import { SubscriptionPlan, ConsumableItem, MonetizationStatus } from '../../shared/types/monetization';

export const monetizationKeys = {
  all: ['monetization'] as const,
  plans: () => [...monetizationKeys.all, 'plans'] as const,
  consumables: () => [...monetizationKeys.all, 'consumables'] as const,
  status: () => [...monetizationKeys.all, 'status'] as const,
};

const STALE_TIME = 1000 * 60 * 5; // 5 minutes

export const useSubscriptionPlans = () => {
  return useQuery({
    queryKey: monetizationKeys.plans(),
    queryFn: async () => {
      const response = await basicApiV1.get('/monetization/plans');
      return response.data as SubscriptionPlan[];
    },
    staleTime: STALE_TIME,
  });
};

export const useConsumableItems = () => {
  return useQuery({
    queryKey: monetizationKeys.consumables(),
    queryFn: async () => {
      const response = await basicApiV1.get('/monetization/consumables');
      return response.data as ConsumableItem[];
    },
    staleTime: STALE_TIME,
  });
};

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
