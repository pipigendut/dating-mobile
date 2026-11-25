import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import apiClient from '../../lib/api';
import { EntityResponse } from '../../shared/types/entity';
import { useChatStore } from '../../store/useChatStore';

/** A user or group the signed-in user blocked. */
export interface BlockedEntry {
  entity: EntityResponse;
  blocked_at: string;
}

export const blockKeys = {
  all: ['blocks'] as const,
};

export const blockApi = {
  list: async () => {
    const response = await apiClient.get<BlockedEntry[]>('/blocks');
    return response.data || [];
  },
  /** Block a user or a group by its entity ID. */
  block: (entityId: string) => apiClient.post('/blocks', { entity_id: entityId }),
  unblock: (entityId: string) => apiClient.delete(`/blocks/${entityId}`),
};

export const useBlockedList = (enabled = true) =>
  useQuery({ queryKey: blockKeys.all, queryFn: blockApi.list, enabled });

/**
 * After a block or unblock, everything that lists people may have changed:
 * discovery, likes, the chat list (locked chats) and the blocked list itself.
 */
export function useRefreshAfterBlockChange() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: blockKeys.all });
    queryClient.invalidateQueries({ queryKey: ['swipe', 'candidates'] });
    queryClient.invalidateQueries({ queryKey: ['likes'] });
    const chat = useChatStore.getState();
    chat.fetchConversations();
    chat.fetchNewMatches(true);
    chat.fetchLikesSummary();
  };
}

export const useBlock = () => {
  const refresh = useRefreshAfterBlockChange();
  return useMutation({ mutationFn: blockApi.block, onSuccess: refresh });
};

export const useUnblock = () => {
  const refresh = useRefreshAfterBlockChange();
  return useMutation({ mutationFn: blockApi.unblock, onSuccess: refresh });
};
