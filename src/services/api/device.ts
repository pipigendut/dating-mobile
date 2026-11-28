import apiClient from '../../lib/api';

/**
 * Push notifications on this device (the one every request names). Which
 * notifications the user wants is a separate setting, the same on all their
 * devices.
 */
export const deviceApi = {
  setPushToken: (fcmToken: string) => apiClient.put('/devices/push-token', { fcm_token: fcmToken }),
  clearPushToken: () => apiClient.delete('/devices/push-token'),
};
