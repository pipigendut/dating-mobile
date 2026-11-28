

import { useBlock } from '../../services/api/block';
import { Profile } from '../types/profile';
import { showAlert } from '../alert/showAlert';

/**
 * Asks for confirmation, then blocks the user or group behind a profile.
 * `onBlocked` runs after the block succeeded (e.g. to close the profile and
 * drop the card).
 */
export function useConfirmBlock() {
  const block = useBlock();

  return (profile: Pick<Profile, 'id' | 'name' | 'type'>, onBlocked?: () => void) => {
    const isGroup = profile.type === 'group';
    const who = profile.name || (isGroup ? 'this group' : 'this person');
    showAlert(
      isGroup ? 'Block Group' : 'Block User',
      `You and ${who} will no longer see each other. A chat you have stays, but nobody can send new messages. You can unblock in Settings.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Block',
          style: 'destructive',
          onPress: () =>
            block.mutate(profile.id, {
              onSuccess: () => onBlocked?.(),
              onError: () => showAlert('Error', 'Failed to block. Please try again later.'),
            }),
        },
      ]
    );
  };
}
