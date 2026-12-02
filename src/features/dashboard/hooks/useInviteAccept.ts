/** Validates a group invite token and accepts it, for InviteAcceptScreen. */
import { useEffect, useState } from 'react';
import { useUserStore } from '../../../store/useUserStore';
import { useGroupStore } from '../../../store/useGroupStore';
import { groupService, ValidateInviteResponse } from '../../../services/api/group';
import { apiMessage } from '../../../lib/apiError';

export function useInviteAccept(token: string | undefined, navigation: any) {
  const { refreshUser } = useUserStore();
  const { group: currentGroup } = useGroupStore();

  const [isLoading, setIsLoading] = useState(true);
  const [isAccepting, setIsAccepting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [inviteData, setInviteData] = useState<ValidateInviteResponse | null>(null);

  const isAlreadyInThisGroup = currentGroup?.id === inviteData?.group_id;

  useEffect(() => {
    if (!token) {
      setError('Invalid invitation link');
      setIsLoading(false);
      return;
    }
    validateInvite();
  }, [token]);

  const validateInvite = async () => {
    try {
      setIsLoading(true);
      const data = await groupService.validateInvite(token as string);

      // An invalid or expired invite is an error answer, caught below.
      if (data.is_valid) {
        setInviteData(data);
      } else {
        setError('Invitation is no longer valid');
      }
    } catch (err: any) {
      setError(apiMessage(err, 'Failed to validate invitation'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleAccept = async () => {
    try {
      setIsAccepting(true);
      const res = await groupService.acceptInvite(token as string);

      if (res.status === 200) {
        // Refresh user store to get new active_entity_id
        await refreshUser();
        // Go to Home
        navigation.reset({
          index: 0,
          routes: [{ name: 'Main' }],
        });
      } else {
        setError(res.data?.message || 'Failed to accept invitation');
      }
    } catch (err: any) {
      setError(apiMessage(err, 'Failed to join group'));
    } finally {
      setIsAccepting(false);
    }
  };

  return { isLoading, isAccepting, error, inviteData, isAlreadyInThisGroup, handleAccept };
}
