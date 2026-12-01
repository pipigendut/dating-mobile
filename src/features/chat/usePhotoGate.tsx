import React, { useState } from 'react';

import { showAlert } from '../../shared/alert/showAlert';
import { useSubscriptionStatus } from '../../services/api/monetization';
import { SubscriptionModal } from '../dashboard/components/SubscriptionModal';

/** The plan feature for sending photos and videos in chats (GIFs are free). */
export const SEND_PHOTOS = 'send_photos';

/**
 * Photos and videos in chats come with a subscription. Without one the
 * attach button looks off and, tapped, says why and offers the plans.
 * Render `plans` once in the screen.
 */
export function usePhotoGate() {
  const { data: status } = useSubscriptionStatus();
  const [plansOpen, setPlansOpen] = useState(false);
  const locked = !status?.features?.[SEND_PHOTOS];

  const explain = () =>
    showAlert('For subscribers', 'Sending photos and videos in chats comes with a subscription. GIFs and messages are free.', [
      { text: 'Not now', style: 'cancel' },
      { text: 'See plans', onPress: () => setPlansOpen(true) },
    ]);

  const plans = <SubscriptionModal isVisible={plansOpen} onClose={() => setPlansOpen(false)} />;
  return { locked, explain, plans };
}
