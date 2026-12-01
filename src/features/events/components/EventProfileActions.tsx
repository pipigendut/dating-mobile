/** The match banner and the Like / Message buttons on an event profile, with the note on how likes work. */
import React from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Heart, MessageCircle } from 'lucide-react-native';

import type { EventProfile } from '../../../services/api/event';
import { font } from '../../../shared/theme/theme';
import type { EventTheme } from '../theme';

interface Props {
  p: EventProfile;
  theme: EventTheme;
  eventStatus: string;
  running: boolean;
  participant: boolean;
  isMe: boolean;
  isLiking: boolean;
  isOpeningChat: boolean;
  onToggleLike: () => void;
  onMessage: () => void;
  onOpenMatchChat: () => void;
}

export default function EventProfileActions({
  p,
  theme,
  eventStatus,
  running,
  participant,
  isMe,
  isLiking,
  isOpeningChat,
  onToggleLike,
  onMessage,
  onOpenMatchChat,
}: Props) {
  return (
    <>
      {p.match && (
        <View style={[styles.match, { backgroundColor: theme.primary }]}>
          <Text style={[styles.matchText, { color: theme.onPrimary }]}>You matched! 💘</Text>
          {p.match.conversation_id && (
            <TouchableOpacity
              style={[styles.chatButton, { borderColor: theme.onPrimaryBorder }]}
              hitSlop={{ top: 4, bottom: 4 }}
              onPress={onOpenMatchChat}
              accessibilityRole="button"
              accessibilityLabel={`Chat with ${p.profile.full_name}`}
            >
              <MessageCircle size={16} color={theme.onPrimary} strokeWidth={2.4} />
              <Text style={[styles.chatText, { color: theme.onPrimary }]}>Chat</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {participant && !isMe && (
        <View style={styles.likeBlock}>
          <View style={styles.actions}>
            <TouchableOpacity
              style={[
                styles.likeButton,
                p.liked_by_me ? { borderColor: theme.primaryText, borderWidth: 1.5 } : { backgroundColor: theme.primary },
                !running && styles.dimmed,
              ]}
              disabled={!running || isLiking}
              onPress={onToggleLike}
              accessibilityRole="button"
              accessibilityLabel={p.liked_by_me ? 'Liked' : 'Like'}
              accessibilityState={{ selected: p.liked_by_me, disabled: !running, busy: isLiking }}
            >
              {isLiking ? (
                <ActivityIndicator color={p.liked_by_me ? theme.primaryText : theme.onPrimary} />
              ) : (
                <>
                  <Heart
                    size={20}
                    color={p.liked_by_me ? theme.primaryText : theme.onPrimary}
                    fill={p.liked_by_me ? theme.primaryText : 'none'}
                    strokeWidth={2.2}
                  />
                  <Text style={[styles.likeText, { color: p.liked_by_me ? theme.primaryText : theme.onPrimary }]}>
                    {p.liked_by_me ? 'Liked' : 'Like'}
                  </Text>
                </>
              )}
            </TouchableOpacity>
            {(running || !!p.conversation_id) && !p.match && (
              <TouchableOpacity
                style={[styles.likeButton, { backgroundColor: theme.primary }]}
                disabled={isOpeningChat}
                onPress={onMessage}
                accessibilityRole="button"
                accessibilityLabel={`Message ${p.profile.full_name}`}
                accessibilityState={{ busy: isOpeningChat }}
              >
                {isOpeningChat ? (
                  <ActivityIndicator color={theme.onPrimary} />
                ) : (
                  <>
                    <MessageCircle size={20} color={theme.onPrimary} strokeWidth={2.4} />
                    <Text style={[styles.likeText, { color: theme.onPrimary }]}>Message</Text>
                  </>
                )}
              </TouchableOpacity>
            )}
          </View>
          <Text style={[styles.note, { color: theme.textSecondary }]}>
            {running
              ? 'Likes stay private. Matches are revealed when the event ends.'
              : eventStatus === 'published'
                ? 'Likes and messages open when the event starts.'
                : 'The event is over: likes are closed.'}
          </Text>
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  match: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    borderRadius: 22,
    paddingVertical: 14,
    paddingLeft: 18,
    paddingRight: 14,
  },
  matchText: { ...font('extrabold', 18), flexShrink: 1 },
  chatButton: {
    height: 40,
    paddingHorizontal: 18,
    borderRadius: 999,
    borderWidth: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  chatText: { ...font('extrabold', 14) },
  likeBlock: { gap: 6 },
  actions: { flexDirection: 'row', gap: 10 },
  likeButton: { flex: 1, height: 52, borderRadius: 999, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  likeText: { ...font('extrabold', 16) },
  dimmed: { opacity: 0.45 },
  note: { ...font('medium', 13, 18), textAlign: 'center' },
});
