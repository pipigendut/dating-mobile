import { useEffect, useState } from 'react';
import { Linking } from 'react-native';
import { useNavigation } from '@react-navigation/native';

import { useUserStore } from '../../../store/useUserStore';

const LINK = /event-invite\/([A-Za-z0-9_-]+)/;

/** The token of an event invite link, if url is one. */
export function inviteTokenFrom(url: string | null | undefined): string | null {
  const m = url ? LINK.exec(url) : null;
  return m ? m[1] : null;
}

/**
 * Opens event invite links (swipee://event-invite/<token>). A link opened
 * before signing in (or finishing onboarding) waits, and opens once the user
 * can use the app. Mount inside NavigationContainer.
 */
export default function EventLinkHandler() {
  const navigation = useNavigation<any>();
  const { isLoggedIn, userStatus } = useUserStore();
  const ready = isLoggedIn && userStatus === 'active';
  const [pending, setPending] = useState<string | null>(null);

  useEffect(() => {
    Linking.getInitialURL().then((url) => setPending((p) => inviteTokenFrom(url) ?? p));
    const sub = Linking.addEventListener('url', ({ url }) => {
      const token = inviteTokenFrom(url);
      if (token) setPending(token);
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (ready && pending) {
      navigation.navigate('EventInviteLink', { token: pending });
      setPending(null);
    }
  }, [ready, pending, navigation]);

  return null;
}
