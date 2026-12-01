/** The discovery filters the user set, kept on this device per account, with Explorer Mode tied to the plan. */
import { useEffect, useState } from 'react';
import { DEFAULT_FILTERS, type DeckFilters } from '../filters';
import { loadFilters, saveFilters } from '../savedFilters';
import { useSubscriptionStatus } from '../../../services/api/monetization';

export function useDeckFilters(userId: string | undefined) {
  // The filters the user set, kept on this device per account (savedFilters);
  // the decks wait for them so they don't load once with the defaults first.
  const [filters, setFilters] = useState<DeckFilters>(DEFAULT_FILTERS);
  const [filtersReady, setFiltersReady] = useState(false);
  const { data: subscription } = useSubscriptionStatus();

  useEffect(() => {
    if (!userId) return;
    let live = true;
    setFiltersReady(false);
    // Explorer Mode is checked against the plan once it is known, below.
    loadFilters(userId, true).then((saved) => {
      if (!live) return;
      setFilters(saved);
      setFiltersReady(true);
    });
    return () => {
      live = false;
    };
  }, [userId]);

  // Explorer Mode needs a plan with passport_mode: off once that plan ends.
  const canExplore = !!subscription?.features?.passport_mode;
  useEffect(() => {
    if (!subscription || canExplore || !filters.explorerMode || !userId) return;
    const kept = { ...filters, explorerMode: false };
    setFilters(kept);
    void saveFilters(userId, kept);
  }, [subscription, canExplore, filters, userId]);

  const applyFilters = (next: DeckFilters) => {
    setFilters(next);
    if (userId) void saveFilters(userId, next);
  };

  return { filters, filtersReady, applyFilters };
}
