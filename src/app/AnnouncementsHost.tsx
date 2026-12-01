import React, { useEffect, useState } from 'react';
import { Linking } from 'react-native';
import { useNavigation } from '@react-navigation/native';

import AnnouncementsModal from '../features/dashboard/components/AnnouncementsModal';
import { SubscriptionModal } from '../features/dashboard/components/SubscriptionModal';
import { AnnouncementTarget } from '../features/dashboard/announcementTarget';
import RedeemCodeModal from '../features/profile/components/RedeemCodeModal';
import { useDueAnnouncements } from '../services/api/announcement';
import { useUserStore } from '../store/useUserStore';

/** A moment after the first screen shows, so the popup does not cover it as it appears. */
const DELAY_MS = 1500;

// Once per launch: set for the life of the app's JavaScript, so coming back
// from the background (or another app) does not show them again; a fresh
// start (the web app reloaded, or the app closed and opened) does.
let shownThisLaunch = false;

/**
 * Announcements, shown once when the app starts, over whatever screen the
 * user lands on: Swipe, Events, anywhere. Which ones are due (once, daily,
 * every open; for whom) is the server's call. Mount inside
 * NavigationContainer.
 */
export default function AnnouncementsHost() {
  const navigation = useNavigation<any>();
  const { isLoggedIn, userStatus } = useUserStore();
  // The navigator mounts only once the app has loaded.
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    const check = () => setMounted(!!navigation.getCurrentRoute());
    check();
    return navigation.addListener('state', check);
  }, [navigation]);
  const ready = isLoggedIn && userStatus === 'active' && mounted && !shownThisLaunch;

  const { data: announcements = [], isSuccess } = useDueAnnouncements(ready);
  const [open, setOpen] = useState(false);
  const [plansOpen, setPlansOpen] = useState(false);
  const [redeemOpen, setRedeemOpen] = useState(false);

  useEffect(() => {
    if (!ready || !isSuccess) return;
    const timer = setTimeout(() => {
      shownThisLaunch = true;
      setOpen(true);
    }, DELAY_MS);
    return () => clearTimeout(timer);
  }, [ready, isSuccess]);

  const openTarget = (target: AnnouncementTarget) => {
    switch (target.kind) {
      case 'url':
        Linking.openURL(target.url).catch((err) => console.error('[Announcements] Failed to open link:', err));
        return;
      case 'events':
        navigation.navigate('Events');
        return;
      case 'event':
        navigation.navigate('EventMode', { eventId: target.eventId });
        return;
      case 'plans':
        setPlansOpen(true);
        return;
      case 'likes':
        navigation.navigate('Main', { screen: 'Likes' });
        return;
      case 'redeem':
        setRedeemOpen(true);
        return;
      case 'profile':
        navigation.navigate('Main', { screen: 'Profile' });
        return;
    }
  };

  return (
    <>
      <AnnouncementsModal announcements={announcements} visible={open} onClose={() => setOpen(false)} onOpenTarget={openTarget} />
      <SubscriptionModal isVisible={plansOpen} onClose={() => setPlansOpen(false)} />
      <RedeemCodeModal isOpen={redeemOpen} onClose={() => setRedeemOpen(false)} />
    </>
  );
}
