import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BadgeCheck, ChevronLeft, Flag, Heart, MessageCircle, Send, Trash2, X } from 'lucide-react-native';

import {
  apiMessage,
  EventComment,
  eventInsideApi,
  useEventComments,
  useEventMutation,
  useEventProfile,
} from '../../../services/api/event';
import { useReportStore } from '../../../store/useReportStore';
import { useToastStore } from '../../../store/useToastStore';
import { useUserStore } from '../../../store/useUserStore';
import PersonAvatar from '../components/PersonAvatar';
import { useEventContext } from '../EventThemeContext';

const MAX_COMMENT = 1000;

function timeAgo(iso: string): string {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return 'now';
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  return `${Math.floor(s / 86400)}d`;
}

/** A participant's profile inside the event: photos, like, match, comments. */
export default function EventProfileScreen() {
  const { event, theme } = useEventContext();
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const entityId: string = route.params.entityId;
  const me = useUserStore((s) => s.userData);
  const openReport = useReportStore((s) => s.open);

  const { data: p, isLoading, error } = useEventProfile(event.id, entityId);
  const { data: comments } = useEventComments(event.id, entityId);
  const [draft, setDraft] = useState('');
  const [replyTo, setReplyTo] = useState<EventComment | null>(null);
  const [photo, setPhoto] = useState(0);

  const running = event.status === 'ongoing';
  const participant = event.my_role === 'participant';
  const isMe = p?.profile.id === me?.id;

  const like = useEventMutation(event.id, (liked: boolean) =>
    liked ? eventInsideApi.unlike(event.id, entityId).then(() => null) : eventInsideApi.like(event.id, entityId)
  );
  const send = useEventMutation(event.id, (v: { body: string; parentId?: string }) =>
    eventInsideApi.addComment(event.id, entityId, v.body, v.parentId)
  );
  const remove = useEventMutation(event.id, (commentId: string) => eventInsideApi.deleteComment(event.id, commentId));

  if (isLoading) return <ActivityIndicator style={[styles.fill, { backgroundColor: theme.background }]} color={theme.primary} />;
  if (error || !p) {
    return (
      <View style={[styles.fill, styles.center, { backgroundColor: theme.background }]}>
        <Text style={{ color: theme.text }}>{apiMessage(error, 'This profile is not available.')}</Text>
        <TouchableOpacity onPress={() => navigation.goBack()} style={{ marginTop: 12 }}>
          <Text style={{ color: theme.primary, fontWeight: '700' }}>Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const photos = p.profile.photos?.length ? p.profile.photos : [];
  const toggleLike = () =>
    like.mutate(p.liked_by_me, {
      onSuccess: (res) => {
        if (res && 'matched' in res && res.matched) {
          useToastStore.getState().showToast(`It's a match with ${p.profile.full_name}!`, 'success');
        }
      },
      onError: (err) => Alert.alert('Could not update', apiMessage(err, 'Please try again.')),
    });
  const unlike = () =>
    p.match
      ? Alert.alert('Take back your like?', 'Your match and its chat end.', [
          { text: 'Keep', style: 'cancel' },
          { text: 'Take back', style: 'destructive', onPress: toggleLike },
        ])
      : toggleLike();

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
        onError: (err) => Alert.alert('Could not post', apiMessage(err, 'Please try again.')),
      }
    );
  };
  const askDelete = (c: EventComment) =>
    Alert.alert('Delete this comment?', c.replies?.length ? 'Its replies go with it.' : undefined, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => remove.mutate(c.id) },
    ]);
  const reportComment = (c: EventComment) =>
    openReport({ entityId: c.author.entity_id, name: c.author.name, eventId: event.id, commentId: c.id });

  const commentView = (c: EventComment, reply = false) => (
    <View key={c.id} style={[styles.comment, reply && styles.reply]}>
      <PersonAvatar name={c.author.name} uri={c.author.photo_url} size={reply ? 28 : 34} />
      <View style={styles.commentBody}>
        <Text style={{ color: theme.text }}>
          <Text style={styles.author}>{c.author.name} </Text>
          {c.body}
        </Text>
        <View style={styles.commentActions}>
          <Text style={[styles.meta, { color: theme.textSecondary }]}>{timeAgo(c.created_at)}</Text>
          {running && participant && (
            <TouchableOpacity onPress={() => setReplyTo(reply ? { ...c, id: c.parent_id ?? c.id } : c)}>
              <Text style={[styles.meta, styles.action, { color: theme.textSecondary }]}>Reply</Text>
            </TouchableOpacity>
          )}
          {c.can_delete && (
            <TouchableOpacity onPress={() => askDelete(c)} accessibilityLabel="Delete comment">
              <Trash2 size={14} color={theme.textSecondary} />
            </TouchableOpacity>
          )}
          {c.author.user_id !== me?.id && (
            <TouchableOpacity onPress={() => reportComment(c)} accessibilityLabel="Report comment">
              <Flag size={14} color={theme.textSecondary} />
            </TouchableOpacity>
          )}
        </View>
        {c.replies?.map((r) => commentView(r, true))}
      </View>
    </View>
  );

  return (
    <KeyboardAvoidingView style={[styles.fill, { backgroundColor: theme.background }]} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }} keyboardShouldPersistTaps="handled">
        <View>
          {photos.length ? (
            <ScrollView
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={(e) => setPhoto(Math.round(e.nativeEvent.contentOffset.x / width))}
            >
              {photos.map((ph) => (
                <Image key={ph.id} source={{ uri: ph.url }} style={{ width, height: width * 1.2 }} />
              ))}
            </ScrollView>
          ) : (
            <View style={{ width, height: width * 0.8, backgroundColor: theme.primary }} />
          )}
          {photos.length > 1 && (
            <View style={styles.dots}>
              {photos.map((ph, i) => (
                <View key={ph.id} style={[styles.dot, { opacity: i === photo ? 1 : 0.4 }]} />
              ))}
            </View>
          )}
          <TouchableOpacity style={[styles.back, { top: insets.top > 0 ? 12 : 12 }]} onPress={() => navigation.goBack()} accessibilityLabel="Back">
            <ChevronLeft size={26} color="#fff" />
          </TouchableOpacity>
          {!isMe && (
            <TouchableOpacity
              style={[styles.back, styles.reportButton]}
              onPress={() => openReport({ entityId, name: p.profile.full_name, eventId: event.id })}
              accessibilityLabel="Report"
            >
              <Flag size={20} color="#fff" />
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.section}>
          <View style={styles.nameRow}>
            <Text style={[styles.name, { color: theme.text }]}>
              {p.profile.full_name}
              {p.profile.age ? `, ${p.profile.age}` : ''}
            </Text>
            {!!p.profile.verified_at && <BadgeCheck size={20} color={theme.primary} />}
          </View>
          {!!p.profile.location_city && <Text style={{ color: theme.textSecondary }}>{p.profile.location_city}</Text>}

          {p.match && (
            <View style={[styles.match, { backgroundColor: theme.primary }]}>
              <Text style={[styles.matchText, { color: theme.onPrimary }]}>You matched! 💘</Text>
              {p.match.conversation_id && (
                <TouchableOpacity
                  style={[styles.chatButton, { borderColor: theme.onPrimary }]}
                  onPress={() =>
                    navigation.navigate('EventChat', {
                      conversationId: p.match!.conversation_id,
                      name: p.profile.full_name,
                      photo: photos[0]?.url,
                    })
                  }
                >
                  <MessageCircle size={16} color={theme.onPrimary} />
                  <Text style={{ color: theme.onPrimary, fontWeight: '700' }}>Chat</Text>
                </TouchableOpacity>
              )}
            </View>
          )}

          {participant && !isMe && (
            <TouchableOpacity
              style={[
                styles.likeButton,
                p.liked_by_me ? { borderColor: theme.primary, borderWidth: 2 } : { backgroundColor: theme.primary },
                !running && { opacity: 0.5 },
              ]}
              disabled={!running || like.isPending}
              onPress={p.liked_by_me ? unlike : toggleLike}
            >
              {like.isPending ? (
                <ActivityIndicator color={p.liked_by_me ? theme.primary : theme.onPrimary} />
              ) : (
                <>
                  <Heart size={20} color={p.liked_by_me ? theme.primary : theme.onPrimary} fill={p.liked_by_me ? theme.primary : 'none'} />
                  <Text style={[styles.likeText, { color: p.liked_by_me ? theme.primary : theme.onPrimary }]}>
                    {p.liked_by_me ? 'Liked' : 'Like'}
                  </Text>
                </>
              )}
            </TouchableOpacity>
          )}
          {participant && !isMe && !running && (
            <Text style={[styles.note, { color: theme.textSecondary }]}>
              {event.status === 'published' ? 'Likes open when the event starts.' : 'The event is over: likes are closed.'}
            </Text>
          )}

          {!!p.profile.bio && <Text style={[styles.bio, { color: theme.text }]}>{p.profile.bio}</Text>}
          {!!p.profile.interests?.length && (
            <View style={styles.chips}>
              {p.profile.interests.map((i) => (
                <Text key={i.id} style={[styles.chip, { color: theme.text, borderColor: theme.border }]}>
                  {i.icon} {i.name}
                </Text>
              ))}
            </View>
          )}
        </View>

        <View style={[styles.section, styles.comments, { borderTopColor: theme.border }]}>
          <Text style={[styles.heading, { color: theme.textSecondary }]}>COMMENTS ({comments?.total ?? 0})</Text>
          {comments?.items.length ? (
            comments.items.map((c) => commentView(c))
          ) : (
            <Text style={{ color: theme.textSecondary }}>No comments yet.</Text>
          )}
        </View>
      </ScrollView>

      {running && participant && (
        <View style={[styles.composer, { backgroundColor: theme.surface, borderTopColor: theme.border, paddingBottom: Math.max(insets.bottom, 8) }]}>
          {replyTo && (
            <View style={styles.replying}>
              <Text style={{ color: theme.textSecondary, flex: 1 }} numberOfLines={1}>
                Replying to {replyTo.author.name}
              </Text>
              <TouchableOpacity onPress={() => setReplyTo(null)} accessibilityLabel="Cancel reply">
                <X size={16} color={theme.textSecondary} />
              </TouchableOpacity>
            </View>
          )}
          <View style={styles.inputRow}>
            <TextInput
              style={[styles.input, { color: theme.text, borderColor: theme.border }]}
              placeholder={replyTo ? 'Write a reply' : `Comment on ${p.profile.full_name}'s profile`}
              placeholderTextColor={theme.textSecondary}
              value={draft}
              onChangeText={setDraft}
              maxLength={MAX_COMMENT}
              multiline
            />
            <TouchableOpacity
              style={[styles.send, { backgroundColor: theme.primary, opacity: draft.trim() ? 1 : 0.5 }]}
              disabled={!draft.trim() || send.isPending}
              onPress={submit}
              accessibilityLabel="Post comment"
            >
              {send.isPending ? <ActivityIndicator color={theme.onPrimary} /> : <Send size={18} color={theme.onPrimary} />}
            </TouchableOpacity>
          </View>
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center', padding: 24 },
  back: { position: 'absolute', left: 12, width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(0,0,0,0.4)', alignItems: 'center', justifyContent: 'center' },
  reportButton: { left: undefined, right: 12, top: 12 },
  dots: { position: 'absolute', bottom: 10, alignSelf: 'center', flexDirection: 'row', gap: 6 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#fff' },
  section: { paddingHorizontal: 16, paddingTop: 16, gap: 10 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  name: { fontSize: 26, fontWeight: '800' },
  match: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderRadius: 14, padding: 12 },
  matchText: { fontSize: 16, fontWeight: '700' },
  chatButton: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6 },
  likeButton: { height: 50, borderRadius: 25, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  likeText: { fontSize: 16, fontWeight: '700' },
  note: { fontSize: 13, textAlign: 'center' },
  bio: { fontSize: 15, lineHeight: 22 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { borderWidth: 1, borderRadius: 14, paddingHorizontal: 10, paddingVertical: 4, fontSize: 13 },
  comments: { borderTopWidth: StyleSheet.hairlineWidth, marginTop: 16 },
  heading: { fontSize: 12, fontWeight: '700', letterSpacing: 0.5 },
  comment: { flexDirection: 'row', gap: 10, marginTop: 6 },
  reply: { marginTop: 10 },
  commentBody: { flex: 1 },
  author: { fontWeight: '700' },
  commentActions: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 4 },
  meta: { fontSize: 12 },
  action: { fontWeight: '700' },
  composer: { borderTopWidth: StyleSheet.hairlineWidth, paddingHorizontal: 12, paddingTop: 8 },
  replying: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 },
  inputRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  input: { flex: 1, minHeight: 40, maxHeight: 120, borderWidth: 1, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 10, fontSize: 15 },
  send: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
});
