/** A comment on an event profile with its replies: author, time, @mention, Reply, delete and report. */
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Flag, Trash2 } from 'lucide-react-native';

import type { EventComment } from '../../../services/api/event';
import { font } from '../../../shared/theme/theme';
import type { EventTheme } from '../theme';
import PersonAvatar from './PersonAvatar';

function timeAgo(iso: string): string {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return 'now';
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  return `${Math.floor(s / 86400)}d`;
}

interface Props {
  comment: EventComment;
  reply?: boolean;
  theme: EventTheme;
  /** The profile owner's user id, to tag their comments as Author. */
  ownerId: string;
  myId?: string;
  canReply: boolean;
  mention: (body: string) => string | undefined;
  onReply: (c: EventComment, isReply: boolean) => void;
  onDelete: (c: EventComment) => void;
  onReport: (c: EventComment) => void;
}

export default function EventCommentThread(props: Props) {
  const { comment: c, reply = false, theme, ownerId, myId, canReply, mention, onReply, onDelete, onReport } = props;
  return (
    <View style={threadStyles.thread}>
      <View style={[threadStyles.comment, reply && threadStyles.reply]}>
        <PersonAvatar name={c.author.name} uri={c.author.photo_url} size={reply ? 30 : 36} />
        <View style={threadStyles.commentBody}>
          <View style={threadStyles.commentHead}>
            <Text style={[threadStyles.author, { color: theme.text }]} numberOfLines={1}>
              {c.author.name}
            </Text>
            {c.author.user_id === ownerId && (
              <Text style={[threadStyles.authorTag, { color: theme.primaryText }]} accessibilityLabel="profile owner">
                Author
              </Text>
            )}
            <Text style={[threadStyles.meta, { color: theme.textSecondary }]}>{timeAgo(c.created_at)}</Text>
          </View>
          <Text style={[threadStyles.commentText, { color: theme.text }]}>
            {(() => {
              const n = mention(c.body);
              return n ? (
                <>
                  <Text style={[threadStyles.mention, { color: theme.primaryText }]}>@{n}</Text>
                  {c.body.slice(n.length + 1)}
                </>
              ) : (
                c.body
              );
            })()}
          </Text>
          <View style={threadStyles.commentMeta}>
            {canReply && (
              <TouchableOpacity
                onPress={() => onReply(c, reply)}
                hitSlop={{ top: 12, bottom: 12, left: 8, right: 8 }}
                accessibilityRole="button"
                accessibilityLabel={`Reply to ${c.author.name}`}
              >
                <Text style={[threadStyles.meta, threadStyles.action, { color: theme.text }]}>Reply</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
        {c.can_delete && (
          <TouchableOpacity
            onPress={() => onDelete(c)}
            style={threadStyles.iconButton}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel="Delete comment"
          >
            <Trash2 size={16} color={theme.textSecondary} strokeWidth={2} />
          </TouchableOpacity>
        )}
        {c.author.user_id !== myId && (
          <TouchableOpacity
            onPress={() => onReport(c)}
            style={threadStyles.iconButton}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel="Report comment"
          >
            <Flag size={16} color={theme.textSecondary} strokeWidth={2} />
          </TouchableOpacity>
        )}
      </View>
      {c.replies?.map((r) => <EventCommentThread key={r.id} {...props} comment={r} reply />)}
    </View>
  );
}

/** Also used by the profile for its "No comments yet." line. */
export const threadStyles = StyleSheet.create({
  thread: { gap: 16 },
  comment: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  reply: { paddingLeft: 46 },
  commentBody: { flex: 1, minWidth: 0 },
  commentText: { ...font('medium', 14, 20) },
  author: { ...font('bold', 14, 20), flexShrink: 1 },
  authorTag: { ...font('extrabold', 12) },
  commentHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  mention: { ...font('bold', 14, 20) },
  commentMeta: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 4 },
  meta: { ...font('semibold', 12) },
  action: { ...font('extrabold', 12) },
  iconButton: { width: 32, height: 32, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
});
