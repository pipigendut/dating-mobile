/** The boost button: whether a boost is on, and which sheet its press opens (activate one, or buy more). */
import { useState } from 'react';
import { useBoostAvailability } from '../../../services/api/boost';

export function useBoostCheck(activeEntityId: string | undefined) {
  const { data: boostData, refetch: refetchBoost } = useBoostAvailability(activeEntityId);
  const isBoostActive = boostData?.is_boosted ?? false;
  const [isBoostOpen, setIsBoostOpen] = useState(false);
  const [isActivateBoostOpen, setIsActivateBoostOpen] = useState(false);
  const [isCheckingBoost, setIsCheckingBoost] = useState(false);

  const handleBoostPress = async () => {
    if (isCheckingBoost) return;
    setIsCheckingBoost(true);
    try {
      const result = await refetchBoost();
      const data = result.data;
      if (data && (data.is_boosted || data.boost_amount > 0)) {
        setIsActivateBoostOpen(true);
      } else {
        setIsBoostOpen(true);
      }
    } catch (error) {
      console.error('[HomeScreen] Failed to check boost availability:', error);
      setIsBoostOpen(true);
    } finally {
      setIsCheckingBoost(false);
    }
  };

  return {
    isBoostActive,
    isCheckingBoost,
    handleBoostPress,
    isBoostOpen,
    setIsBoostOpen,
    isActivateBoostOpen,
    setIsActivateBoostOpen,
  };
}
