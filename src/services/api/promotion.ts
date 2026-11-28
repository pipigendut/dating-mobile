import { useMutation, useQueryClient } from '@tanstack/react-query';
import apiClient from '../../lib/api';
import { useUserStore } from '../../store/useUserStore';
import { monetizationKeys } from './monetization';
import { boostKeys } from './boost';

export type GrantedReward =
  | { kind: 'subscription'; plan: string; days: number; until: string }
  | { kind: 'consumable'; item_type: 'boost' | 'crush'; amount: number };

export interface RedeemCodeResponse {
  promotion: string;
  description: string;
  rewards: GrantedReward[];
}

export const promotionService = {
  /** The server matches the code in any case and ignores spaces. */
  redeem: async (code: string) => {
    const response = await apiClient.post('/promotions/redeem', { code: code.trim() });
    return response.data as RedeemCodeResponse;
  },
};

export interface RewardLine {
  icon: 'plan' | 'boost' | 'crush';
  title: string;
  /** When the plan now runs until, e.g. "until 28 Dec". */
  detail?: string;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const HALF_YEAR_MS = 1000 * 60 * 60 * 24 * 182;

/** "28 Dec"; with the year once the date is far enough away that the month alone is ambiguous. */
export function untilLabel(iso: string, now: Date = new Date()): string {
  const date = new Date(iso);
  const dayMonth = `${date.getDate()} ${MONTHS[date.getMonth()]}`;
  return date.getTime() - now.getTime() > HALF_YEAR_MS ? `${dayMonth} ${date.getFullYear()}` : dayMonth;
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** What a redeemed code gave, one display line per reward. */
export function rewardLines(rewards: GrantedReward[], now: Date = new Date()): RewardLine[] {
  return rewards.map((r) => {
    if (r.kind === 'subscription') {
      return {
        icon: 'plan',
        title: `${r.plan} · ${plural(r.days, 'day', 'days')}`,
        detail: `until ${untilLabel(r.until, now)}`,
      };
    }
    return r.item_type === 'boost'
      ? { icon: 'boost', title: plural(r.amount, 'Boost', 'Boosts') }
      : { icon: 'crush', title: plural(r.amount, 'Crush', 'Crushes') };
  });
}

const REDEEM_ERRORS: Record<number, string> = {
  400: 'Enter a code',
  404: "This code isn't valid or has expired",
  409: "You've already used this code",
  410: 'This code has been used up',
  429: 'Too many tries. Try again later.',
};

/** The message to show under the code input when redeeming failed. */
export function redeemErrorMessage(err: any): string {
  const status: number | undefined = err?.response?.status;
  if (status === undefined) return "Couldn't reach Swipee. Check your connection and try again.";
  return REDEEM_ERRORS[status] ?? 'Could not redeem the code. Try again.';
}

export const useRedeemCode = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: promotionService.redeem,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: monetizationKeys.status() });
      queryClient.invalidateQueries({ queryKey: boostKeys.availability() });
      // My profile reads the plan and the boost and crush counts from the user store.
      useUserStore.getState().refreshUser();
    },
  });
};
