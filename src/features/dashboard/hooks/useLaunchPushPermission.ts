/** Asks for notification permission on first landing, or registers the device when it is already granted. */
import { useEffect } from 'react';
import { asksOnLaunch, FCMService } from '../../../services/notifications/FCMService';

export function useLaunchPushPermission(userId: string | undefined) {
  // Handle initial notification permission request on first landing (post-registration)
  useEffect(() => {
    const checkAndRequestPermission = async () => {
      try {
        const status = await FCMService.permissionStatus();

        if (status === 'not_determined' && asksOnLaunch) {
          const granted = await FCMService.requestPermission();
          if (granted) {
            await FCMService.registerDevice();
          }
        } else if (status === 'granted') {
          // If already authorized, ensure device is registered for this user
          await FCMService.registerDevice();
        }
      } catch (err) {
        console.error('[HomeScreen] Permission request failed:', err);
      }
    };

    if (userId) {
      checkAndRequestPermission();
    }
  }, [userId]);
}
