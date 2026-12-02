/** Logging out of this device or of every device, and forgetting the session locally. */
import { useQueryClient } from '@tanstack/react-query';
import { useUserStore } from '../../../store/useUserStore';
import { authService } from '../../../services/api/auth';
import { signOutWithGoogle } from '../../auth/services/googleAuth';
import { useToastStore } from '../../../store/useToastStore';
import { useChatStore } from '../../../store/useChatStore';
import { useBoostStore } from '../../../store/useBoostStore';
import { showAlert } from '../../../shared/alert/showAlert';
import { apiMessage } from '../../../lib/apiError';

export function useLogout() {
  const { resetUser } = useUserStore();
  const { resetChat } = useChatStore();
  const { reset: resetBoost } = useBoostStore();
  const queryClient = useQueryClient();
  const { showToast } = useToastStore();

  const handleLogout = () => {
    showAlert('Logout', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: async () => {
          try {
            // Signs out this device only; the server stops its push too.
            await authService.logout();
          } catch (e) {
            console.error('Logout error:', e);
          } finally {
            await clearSession();
          }
        }
      },
    ]);
  };

  // Forgets the signed-in user on this device.
  const clearSession = async () => {
    await signOutWithGoogle();
    await resetUser();
    resetChat();
    resetBoost();
    queryClient.clear();
  };

  const handleLogoutAll = () => {
    showAlert(
      'Log out of all devices',
      'You will be signed out on every phone and browser, this one too. Use it if you lost a device.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Log out everywhere',
          style: 'destructive',
          onPress: async () => {
            try {
              await authService.logoutAll();
            } catch (e: any) {
              showToast(apiMessage(e, 'Could not log out of all devices'), 'error');
              return;
            }
            await clearSession();
          },
        },
      ]
    );
  };

  return { handleLogout, handleLogoutAll, clearSession };
}
