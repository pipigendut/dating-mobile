import { useEffect } from 'react';

import { useUserStore } from '../../store/useUserStore';
import { identify } from './store';

/** Keeps the store's user the signed-in one, so store purchases are credited to them. Mount once. */
export default function StoreIdentity() {
  const userId = useUserStore((s) => (s.isLoggedIn ? (s.userData.id ?? null) : null));

  useEffect(() => {
    identify(userId).catch((e) => console.warn('Could not identify the user to the store', e));
  }, [userId]);

  return null;
}
