import { Linking, Platform } from 'react-native';

import { showAlert } from '../../shared/alert/showAlert';
import { useNotificationStore } from '../../store/useNotificationStore';
import { useToastStore } from '../../store/useToastStore';
import { FCMService, pushSupported, pushUnavailable } from './FCMService';

/** How turning push on went. */
export type EnablePushResult = 'enabled' | 'unavailable' | 'blocked' | 'failed';

/**
 * Turns push on for this device: asks for permission when it still can, then
 * sends the push token to the server. The home screen's prompt and the
 * switch in Settings both use it, so they say the same things.
 */
export async function enablePush(): Promise<EnablePushResult> {
  if (!pushSupported) return 'unavailable';
  try {
    const granted = (await FCMService.permissionStatus()) === 'granted' || (await FCMService.requestPermission());
    if (!granted) {
      useNotificationStore.getState().setPushEnabled(false);
      return 'blocked';
    }
    await FCMService.registerDevice();
    useNotificationStore.getState().setPushEnabled(true);
    return 'enabled';
  } catch (err) {
    console.error('[enablePush] failed:', err);
    return 'failed';
  }
}

const UNAVAILABLE: Record<NonNullable<typeof pushUnavailable>, string> = {
  needs_home_screen:
    'On iPhone, notifications work in the Swipee app on your Home Screen. In Safari, tap Share › Add to Home Screen, open Swipee from there, then turn notifications on.',
  browser: 'This browser can’t show notifications. Open Swipee in Chrome or Safari, or install the app.',
  not_configured: 'Notifications aren’t available on the web yet. Get the Swipee app to be notified.',
};

/** Tells the user how turning push on went, and what to do when it didn't. */
export function explainPush(result: EnablePushResult): void {
  const { showToast } = useToastStore.getState();
  switch (result) {
    case 'enabled':
      showToast('Notifications are on', 'success');
      return;
    case 'unavailable':
      showAlert('Notifications aren’t available here', UNAVAILABLE[pushUnavailable ?? 'browser']);
      return;
    case 'blocked':
      if (Platform.OS === 'web') {
        showAlert(
          'Notifications are blocked',
          'Swipee isn’t allowed to notify you in this browser. Allow notifications in the site’s settings (on iPhone: Settings › Notifications › Swipee), then try again.'
        );
        return;
      }
      showAlert('Turn on notifications', 'Allow notifications for Swipee in your phone’s settings to hear about new likes, matches and messages.', [
        { text: 'Not now', style: 'cancel' },
        { text: 'Open Settings', onPress: () => Linking.openSettings() },
      ]);
      return;
    case 'failed':
      showToast('Couldn’t turn notifications on. Try again.', 'error');
  }
}
