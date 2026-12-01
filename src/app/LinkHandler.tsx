import React, { useEffect, useState } from 'react';
import { Linking, Platform } from 'react-native';
import { useNavigation } from '@react-navigation/native';

import RedeemCodeModal from '../features/profile/components/RedeemCodeModal';
import { parseAppLink } from '../lib/appLinks';
import { usePendingLinkStore } from '../store/usePendingLinkStore';
import { useUserStore } from '../store/useUserStore';

/**
 * Opens the page of a link the app was opened with (a shared https link or a
 * swipee:// one). A link opened before signing in, or before onboarding is
 * done, waits and opens once the user can use the app. Mount inside
 * NavigationContainer.
 */
export default function LinkHandler() {
  const navigation = useNavigation<any>();
  const { isLoggedIn, userStatus } = useUserStore();
  // The navigator mounts only once the app has loaded; a link waits for it.
  const [mounted, setMounted] = useState(false);
  const ready = isLoggedIn && userStatus === 'active' && mounted;
  const { link: pending, setLink: setPending } = usePendingLinkStore();
  const [redeemCode, setRedeemCode] = useState<string | null>(null);

  useEffect(() => {
    const check = () => setMounted(!!navigation.getCurrentRoute());
    check();
    return navigation.addListener('state', check);
  }, [navigation]);

  useEffect(() => {
    Linking.getInitialURL().then((url) => {
      const link = parseAppLink(url);
      if (!link) return;
      setPending(link);
      // The browser keeps the address; the page is handled once, so a reload
      // starts at the app's home.
      if (Platform.OS === 'web') history.replaceState(null, '', '/app');
    });
    const sub = Linking.addEventListener('url', ({ url }) => {
      const link = parseAppLink(url);
      if (link) setPending(link);
    });
    return () => sub.remove();
  }, [setPending]);

  useEffect(() => {
    if (!ready || !pending) return;
    switch (pending.kind) {
      case 'event_invite':
        navigation.navigate('EventInviteLink', { token: pending.token });
        break;
      case 'group_invite':
        navigation.navigate('InviteAccept', { token: pending.token });
        break;
      case 'events':
        navigation.navigate('Events');
        break;
      case 'event':
        navigation.navigate('EventMode', { eventId: pending.eventId });
        break;
      case 'redeem':
        setRedeemCode(pending.code ?? '');
        break;
      case 'order':
        navigation.navigate('PaymentResult', { orderId: pending.uuid });
        break;
      case 'subscription':
        navigation.navigate('Subscription');
        break;
    }
    setPending(null);
  }, [ready, pending, setPending, navigation]);

  return (
    <RedeemCodeModal
      isOpen={redeemCode !== null}
      initialCode={redeemCode ?? undefined}
      onClose={() => setRedeemCode(null)}
    />
  );
}
