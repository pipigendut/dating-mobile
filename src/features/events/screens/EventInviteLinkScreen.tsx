import React from 'react';
import { useRoute } from '@react-navigation/native';

import { useRequestByShareLink, useShareLinkPreview } from '../../../services/api/event';
import JoinPreview from '../components/JoinPreview';

/**
 * An event's share link (no longer shown to organizers, but links already
 * shared keep working): the event, then a request to join.
 */
export default function EventInviteLinkScreen() {
  const route = useRoute<any>();
  const token: string = route.params?.token ?? '';
  const preview = useShareLinkPreview(token);
  const request = useRequestByShareLink();
  return (
    <JoinPreview
      preview={preview}
      lead="Someone shared this event with you."
      missing="This link no longer works. Ask the organizer for their invite code."
      request={() => request.mutateAsync(token)}
      requesting={request.isPending}
    />
  );
}
