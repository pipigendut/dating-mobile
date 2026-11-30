import { useMutation } from '@tanstack/react-query';

import { userService } from '../../services/api/user';
import { useToastStore } from '../../store/useToastStore';
import { useUserStore } from '../../store/useUserStore';
import { mapUserResponseToData } from '../../utils/userMapper';

/**
 * Show me in Swipe: off keeps the user out of everyone's Swipe deck and out
 * of swiping (here for events only). The switch moves at once and goes back
 * if the server refuses.
 */
export function useShowInSwipe() {
  const show = useUserStore((s) => s.userData.showInSwipe ?? true);
  const setUserData = useUserStore((s) => s.setUserData);
  const mutation = useMutation({
    mutationFn: (on: boolean) => userService.updateProfile({ show_in_swipe: on }),
    onMutate: (on) => setUserData((prev) => ({ ...prev, showInSwipe: on })),
    onSuccess: (profile) => setUserData((prev) => ({ ...prev, ...mapUserResponseToData(profile) })),
    onError: (_err, on) => {
      setUserData((prev) => ({ ...prev, showInSwipe: !on }));
      useToastStore.getState().showToast('Could not change the setting. Try again.', 'error');
    },
  });
  return { show, set: (on: boolean) => mutation.mutate(on), busy: mutation.isPending };
}
