import React from 'react';
import { useRoute } from '@react-navigation/native';

import { useInviteCodePreview, useRequestByInviteCode } from '../../../services/api/event';
import JoinPreview from '../components/JoinPreview';

/** The event an invite code leads to, then a request to join (the organizers approve). */
export default function EventCodeScreen() {
  const route = useRoute<any>();
  const code: string = route.params?.code ?? '';
  const preview = useInviteCodePreview(code);
  const request = useRequestByInviteCode();
  return (
    <JoinPreview
      preview={preview}
      title="Invite code"
      lead={`Code ${code}`}
      missing="This code doesn't match any event. Check it, or ask the organizer: they may have made a new one."
      request={() => request.mutateAsync(code)}
      requesting={request.isPending}
    />
  );
}
