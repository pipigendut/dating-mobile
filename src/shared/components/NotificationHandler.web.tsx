import { useEffect, useState } from 'react';
import { useNavigation } from '@react-navigation/native';

import { applyPush, openNotification, type NotificationData } from '../../services/notifications/pushNotification';
import { useUserStore } from '../../store/useUserStore';

/** The query parameter the service worker opens the app with when no window is open. */
const OPEN_PARAM = 'notification';

function launchNotification(): NotificationData | null {
  const raw = new URLSearchParams(window.location.search).get(OPEN_PARAM);
  if (!raw) return null;
  window.history.replaceState(null, '', window.location.pathname);
  try {
    return JSON.parse(raw) as NotificationData;
  } catch {
    return null;
  }
}

/**
 * Web push: the service worker shows each notification and tells the open
 * app about it. A tapped notification opens its screen once the user can
 * use the app. Mount inside NavigationContainer.
 */
export default function NotificationHandler() {
  const navigation = useNavigation<any>();
  const { isLoggedIn, userStatus } = useUserStore();
  const [mounted, setMounted] = useState(false);
  const [pending, setPending] = useState<NotificationData | null>(launchNotification);
  const ready = isLoggedIn && userStatus === 'active' && mounted;

  useEffect(() => {
    const check = () => setMounted(!!navigation.getCurrentRoute());
    check();
    return navigation.addListener('state', check);
  }, [navigation]);

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    const onMessage = (event: MessageEvent) => {
      const { type, data } = (event.data ?? {}) as { type?: string; data?: NotificationData };
      if (type === 'push') applyPush(data);
      if (type === 'notification-click' && data) setPending(data);
    };
    navigator.serviceWorker.addEventListener('message', onMessage);
    return () => navigator.serviceWorker.removeEventListener('message', onMessage);
  }, []);

  useEffect(() => {
    if (!ready || !pending) return;
    openNotification(pending, navigation);
    setPending(null);
  }, [ready, pending, navigation]);

  return null;
}
