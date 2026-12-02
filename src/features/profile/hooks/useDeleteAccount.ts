/** The Delete Account confirmation: modal state, the typed DELETE word and the deletion itself. */
import { useState } from 'react';
import { userService } from '../../../services/api/user';
import { useToastStore } from '../../../store/useToastStore';
import { showAlert } from '../../../shared/alert/showAlert';
import { apiMessage } from '../../../lib/apiError';

export function useDeleteAccount(clearSession: () => Promise<void>) {
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const { showToast } = useToastStore();

  const confirmDelete = async () => {
    if (deleteConfirmText === 'DELETE') {
      try {
        // The server signs the account out everywhere.
        await userService.deleteAccount();
        setIsDeleteModalOpen(false);
        await clearSession();
        showToast('Account deleted successfully', 'success');
      } catch (e: any) {
        console.error('Delete account error:', e);
        if (e.response?.status === 409) {
          // An organizer of an event that is running cannot leave yet.
          setIsDeleteModalOpen(false);
          showAlert('Your event is running', e.response?.data?.message);
          return;
        }
        showToast(apiMessage(e, 'Failed to delete account'), 'error');
      }
    }
  };

  return { isDeleteModalOpen, setIsDeleteModalOpen, deleteConfirmText, setDeleteConfirmText, confirmDelete };
}
