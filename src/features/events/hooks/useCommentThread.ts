/** Comments on a participant's event profile: the thread, the draft and reply target, and post / delete / report. */
import { useState } from 'react';

import { EventComment, eventInsideApi, useEventComments, useEventMutation } from '../../../services/api/event';
import { apiMessage } from '../../../lib/apiError';
import { useReportStore } from '../../../store/useReportStore';
import { showAlert } from '../../../shared/alert/showAlert';

export function useCommentThread(eventId: string, entityId: string, myId: string | undefined) {
  const openReport = useReportStore((s) => s.open);
  const { data: comments } = useEventComments(eventId, entityId);
  const [draft, setDraft] = useState('');
  const [replyTo, setReplyTo] = useState<EventComment | null>(null);

  const send = useEventMutation(eventId, (v: { body: string; parentId?: string }) =>
    eventInsideApi.addComment(eventId, entityId, v.body, v.parentId)
  );
  const remove = useEventMutation(eventId, (commentId: string) => eventInsideApi.deleteComment(eventId, commentId));

  const submit = () => {
    const body = draft.trim();
    if (!body) return;
    send.mutate(
      { body, parentId: replyTo?.id },
      {
        onSuccess: () => {
          setDraft('');
          setReplyTo(null);
        },
        onError: (err) => showAlert('Could not post', apiMessage(err, 'Please try again.')),
      }
    );
  };
  const askDelete = (c: EventComment) =>
    showAlert('Delete this comment?', c.replies?.length ? 'Its replies go with it.' : undefined, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => remove.mutate(c.id) },
    ]);
  const reportComment = (c: EventComment) =>
    openReport({ entityId: c.author.entity_id, name: c.author.name, eventId, commentId: c.id });

  // Names in this thread, longest first, so "@Ayu Lestari" wins over "@Ayu".
  const names = [...new Set((comments?.items ?? []).flatMap((c) => [c, ...(c.replies ?? [])]).map((c) => c.author.name))].sort(
    (a, b) => b.length - a.length
  );
  // A reply starting with @Name (as Reply writes it) shows the name in bold.
  const mention = (body: string) => names.find((n) => body.startsWith(`@${n}`));
  // The tag a draft starts with ("@Name "), if any.
  const leadingTag = (text: string) => {
    const n = names.find((name) => text.startsWith(`@${name} `));
    return n ? `@${n} ` : '';
  };
  const startReply = (c: EventComment, isReply: boolean) => {
    setReplyTo({ ...c, id: isReply ? (c.parent_id ?? c.id) : c.id });
    // Tag the person replied to, as on Instagram; not yourself. It replaces
    // the tag of an earlier Reply tap.
    const tag = c.author.user_id === myId ? '' : `@${c.author.name} `;
    setDraft((d) => tag + d.slice(leadingTag(d).length));
  };
  const cancelReply = () => {
    setDraft((d) => d.slice(leadingTag(d).length));
    setReplyTo(null);
  };

  return {
    comments,
    draft,
    setDraft,
    replyTo,
    isSending: send.isPending,
    submit,
    askDelete,
    reportComment,
    mention,
    startReply,
    cancelReply,
  };
}
