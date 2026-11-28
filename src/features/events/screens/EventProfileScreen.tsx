import React, { useState } from 'react';
import { ActivityIndicator, Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, useWindowDimensions, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { BadgeCheck, ChevronLeft, Flag, Heart, MapPin, MessageCircle, Send, Trash2, X } from 'lucide-react-native';

import { GlassButton, GlassChip } from '../../../shared/components/ui/Glass';
import { font, glass, VERIFIED_BLUE } from '../../../shared/theme/theme';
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
import EventStatusBar from '../components/EventStatusBar';
import PersonAvatar from '../components/PersonAvatar';
import { useEventContext } from '../EventThemeContext';
import { alpha } from '../theme';
import { showAlert } from '../../../shared/alert/showAlert';

const MAX_COMMENT = 1000;
const SHADE_TOP = ['rgba(0,0,0,0.45)', 'rgba(0,0,0,0)'] as const;
const SHADE_BOTTOM = ['rgba(0,0,0,0)', 'rgba(0,0,0,0.4)', 'rgba(0,0,0,0.88)'] as const;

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
  const { width, height } = useWindowDimensions();
  const heroHeight = Math.min(width * 1.44, height * 0.7);
  const entityId: string = route.params.entityId;
  const me = useUserStore((s) => s.userData);
  const openReport = useReportStore((s) => s.open);

  const { data: p, isLoading, error } = useEventProfile(event.id, entityId);
  const { data: comments } = useEventComments(event.id, entityId);
  const [draft, setDraft] = useState('');
  const [replyTo, setReplyTo] = useState<EventComment | null>(null);
  const [photo, setPhoto] = useState(0);
  const [composerHeight, setComposerHeight] = useState(0);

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

  if (isLoading) return <ActivityIndicator style={[styles.fill, { backgroundColor: theme.background }]} color={theme.primaryText} />;
  if (error || !p) {
    return (
      <View style={[styles.fill, styles.center, { backgroundColor: theme.background }]}>
        <EventStatusBar light={theme.isDark} />
        <Text style={[styles.errorText, { color: theme.text }]}>{apiMessage(error, 'This profile is not available.')}</Text>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={[styles.errorBack, { backgroundColor: theme.surface, borderColor: theme.border }]}
          accessibilityRole="button"
        >
          <Text style={[styles.errorBackText, { color: theme.text }]}>Back</Text>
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
      onError: (err) => showAlert('Could not update', apiMessage(err, 'Please try again.')),
    });
  const unlike = () =>
    p.match
      ? showAlert('Take back your like?', 'Your match and its chat end.', [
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
    openReport({ entityId: c.author.entity_id, name: c.author.name, eventId: event.id, commentId: c.id });

  const commentView = (c: EventComment, reply = false) => (
    <View key={c.id} style={styles.thread}>
      <View style={[styles.comment, reply && styles.reply]}>
        <PersonAvatar name={c.author.name} uri={c.author.photo_url} size={reply ? 30 : 36} />
        <View style={styles.commentBody}>
          <Text style={[styles.commentText, { color: theme.text }]}>
            <Text style={styles.author}>{c.author.name} </Text>
            {c.body}
          </Text>
          <View style={styles.commentMeta}>
            <Text style={[styles.meta, { color: theme.textSecondary }]}>{timeAgo(c.created_at)}</Text>
            {running && participant && (
              <TouchableOpacity
                onPress={() => setReplyTo(reply ? { ...c, id: c.parent_id ?? c.id } : c)}
                hitSlop={{ top: 12, bottom: 12, left: 8, right: 8 }}
                accessibilityRole="button"
                accessibilityLabel={`Reply to ${c.author.name}`}
              >
                <Text style={[styles.meta, styles.action, { color: theme.text }]}>Reply</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
        {c.can_delete && (
          <TouchableOpacity
            onPress={() => askDelete(c)}
            style={styles.iconButton}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel="Delete comment"
          >
            <Trash2 size={16} color={theme.textSecondary} strokeWidth={2} />
          </TouchableOpacity>
        )}
        {c.author.user_id !== me?.id && (
          <TouchableOpacity
            onPress={() => reportComment(c)}
            style={styles.iconButton}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel="Report comment"
          >
            <Flag size={16} color={theme.textSecondary} strokeWidth={2} />
          </TouchableOpacity>
        )}
      </View>
      {c.replies?.map((r) => commentView(r, true))}
    </View>
  );

  const hasPhotos = photos.length > 0;
  // Over a photo the name is white on a shade; with no photo it sits on the primary color.
  const onHero = hasPhotos ? glass.content : theme.onPrimary;
  const composing = running && participant;

  return (
    <KeyboardAvoidingView style={[styles.fill, { backgroundColor: theme.background }]} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <EventStatusBar light={hasPhotos || theme.onPrimary === '#FFFFFF'} />
      <ScrollView
        contentContainerStyle={{ paddingBottom: composing ? composerHeight + 12 : insets.bottom + 24 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View
          style={[styles.hero, { height: heroHeight, backgroundColor: theme.primary }]}
          accessibilityLabel={hasPhotos ? `${p.profile.full_name}'s photos, ${photo + 1} of ${photos.length}` : undefined}
        >
          {hasPhotos && (
            <ScrollView
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={(e) => setPhoto(Math.round(e.nativeEvent.contentOffset.x / width))}
            >
              {photos.map((ph) => (
                <Image key={ph.id} source={{ uri: ph.url }} style={{ width, height: heroHeight }} />
              ))}
            </ScrollView>
          )}
          {hasPhotos && (
            <>
              <LinearGradient colors={SHADE_TOP} style={[styles.shadeTop, { height: insets.top + 120 }]} pointerEvents="none" />
              <LinearGradient colors={SHADE_BOTTOM} locations={[0, 0.32, 1]} style={styles.shadeBottom} pointerEvents="none" />
            </>
          )}
          <View style={[styles.heroInfo, { bottom: photos.length > 1 ? 44 : 24 }]} pointerEvents="none">
            <View style={styles.nameRow}>
              <Text style={[styles.name, { color: onHero }]} numberOfLines={1}>
                {p.profile.full_name}
              </Text>
              {!!p.profile.age && <Text style={[styles.age, { color: onHero }]}>{p.profile.age}</Text>}
              {!!p.profile.verified_at && (
                <BadgeCheck size={26} color={glass.content} fill={VERIFIED_BLUE} accessibilityLabel="Verified" />
              )}
            </View>
            {!!p.profile.location_city && (
              <GlassChip
                label={p.profile.location_city}
                icon={<MapPin size={13} color={glass.content} strokeWidth={2.2} />}
                style={styles.cityChip}
              />
            )}
          </View>
          {photos.length > 1 && (
            <View style={styles.dots} pointerEvents="none">
              {photos.map((ph, i) => (
                <View key={ph.id} style={[styles.dot, i === photo ? styles.dotActive : styles.dotIdle]} />
              ))}
            </View>
          )}
          <GlassButton
            size={44}
            style={[styles.heroButton, { top: insets.top + 14, left: 14 }]}
            onPress={() => navigation.goBack()}
            accessibilityLabel="Back"
          >
            <ChevronLeft size={22} color={glass.content} strokeWidth={2.6} />
          </GlassButton>
          {!isMe && (
            <GlassButton
              size={44}
              style={[styles.heroButton, { top: insets.top + 14, right: 14 }]}
              onPress={() => openReport({ entityId, name: p.profile.full_name, eventId: event.id })}
              accessibilityLabel={`Report ${p.profile.full_name}`}
            >
              <Flag size={18} color={glass.content} strokeWidth={2.2} />
            </GlassButton>
          )}
        </View>

        <View style={styles.body}>
          {p.match && (
            <View style={[styles.match, { backgroundColor: theme.primary }]}>
              <Text style={[styles.matchText, { color: theme.onPrimary }]}>You matched! 💘</Text>
              {p.match.conversation_id && (
                <TouchableOpacity
                  style={[styles.chatButton, { borderColor: theme.onPrimaryBorder }]}
                  hitSlop={{ top: 4, bottom: 4 }}
                  onPress={() =>
                    navigation.navigate('EventChat', {
                      conversationId: p.match!.conversation_id,
                      name: p.profile.full_name,
                      photo: photos[0]?.url,
                      verified: !!p.profile.verified_at,
                    })
                  }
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
              <TouchableOpacity
                style={[
                  styles.likeButton,
                  p.liked_by_me ? { borderColor: theme.primaryText, borderWidth: 1.5 } : { backgroundColor: theme.primary },
                  !running && styles.dimmed,
                ]}
                disabled={!running || like.isPending}
                onPress={p.liked_by_me ? unlike : toggleLike}
                accessibilityRole="button"
                accessibilityLabel={p.liked_by_me ? 'Liked' : 'Like'}
                accessibilityState={{ selected: p.liked_by_me, disabled: !running, busy: like.isPending }}
              >
                {like.isPending ? (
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
              {!running && (
                <Text style={[styles.note, { color: theme.textSecondary }]}>
                  {event.status === 'published' ? 'Likes open when the event starts.' : 'The event is over: likes are closed.'}
                </Text>
              )}
            </View>
          )}

          {!!p.profile.bio && (
            <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Text style={[styles.label, { color: theme.textSecondary }]} accessibilityRole="header">
                About me
              </Text>
              <Text style={[styles.bio, { color: theme.text }]}>{p.profile.bio}</Text>
            </View>
          )}

          {!!p.profile.interests?.length && (
            <View style={[styles.card, styles.chipsCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Text style={[styles.label, { color: theme.textSecondary }]} accessibilityRole="header">
                Interests
              </Text>
              <View style={styles.chips}>
                {p.profile.interests.map((i) => (
                  <View key={i.id} style={[styles.chip, { backgroundColor: theme.background, borderColor: theme.border }]}>
                    <Text style={[styles.chipText, { color: theme.text }]}>
                      {i.icon} {i.name}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          <View style={[styles.card, styles.commentsCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={[styles.label, { color: theme.textSecondary }]} accessibilityRole="header">
              Comments ({comments?.total ?? 0})
            </Text>
            {comments?.items.length ? (
              comments.items.map((c) => commentView(c))
            ) : (
              <Text style={[styles.commentText, { color: theme.textSecondary }]}>No comments yet.</Text>
            )}
          </View>
        </View>
      </ScrollView>

      {composing && (
        <View style={styles.composer} onLayout={(e) => setComposerHeight(e.nativeEvent.layout.height)}>
          <LinearGradient
            colors={[alpha(theme.background, 0), theme.background]}
            locations={[0, 0.4]}
            style={StyleSheet.absoluteFill}
            pointerEvents="none"
          />
          <View style={{ paddingBottom: Math.max(insets.bottom, 16) + 10 }}>
            {replyTo && (
              <View style={[styles.replying, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <Text style={[styles.replyingText, { color: theme.textSecondary }]} numberOfLines={1}>
                  Replying to {replyTo.author.name}
                </Text>
                <TouchableOpacity onPress={() => setReplyTo(null)} style={styles.replyingClose} accessibilityRole="button" accessibilityLabel="Cancel reply">
                  <X size={16} color={theme.textSecondary} strokeWidth={2.4} />
                </TouchableOpacity>
              </View>
            )}
            <View style={styles.inputRow}>
              <View style={[styles.inputPill, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <TextInput
                  style={[styles.input, { color: theme.text }]}
                  placeholder={replyTo ? 'Write a reply' : `Comment on ${p.profile.full_name}'s profile`}
                  placeholderTextColor={theme.textSecondary}
                  value={draft}
                  onChangeText={setDraft}
                  maxLength={MAX_COMMENT}
                  multiline
                  accessibilityLabel="Comment"
                />
              </View>
              <TouchableOpacity
                style={[styles.send, { backgroundColor: theme.primary, shadowColor: theme.primary }, !draft.trim() && styles.dimmed]}
                disabled={!draft.trim() || send.isPending}
                onPress={submit}
                accessibilityRole="button"
                accessibilityLabel="Post comment"
                accessibilityState={{ disabled: !draft.trim(), busy: send.isPending }}
              >
                {send.isPending ? <ActivityIndicator color={theme.onPrimary} /> : <Send size={20} color={theme.onPrimary} strokeWidth={2.2} />}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center', padding: 24, gap: 14 },
  errorText: { ...font('semibold', 15, 22), textAlign: 'center' },
  errorBack: { minHeight: 44, paddingHorizontal: 20, borderRadius: 999, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  errorBackText: { ...font('extrabold', 15) },
  hero: { borderBottomLeftRadius: 28, borderBottomRightRadius: 28, overflow: 'hidden' },
  shadeTop: { position: 'absolute', left: 0, right: 0, top: 0 },
  shadeBottom: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '42%' },
  heroButton: { position: 'absolute' },
  heroInfo: { position: 'absolute', left: 20, right: 20, gap: 8 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  name: { ...font('extrabold', 34, 40), letterSpacing: -0.6, flexShrink: 1 },
  age: { ...font('regular', 30, 38) },
  cityChip: { alignSelf: 'flex-start' },
  dots: { position: 'absolute', left: 0, right: 0, bottom: 18, flexDirection: 'row', justifyContent: 'center', gap: 6 },
  dot: { height: 7, borderRadius: 999 },
  dotActive: { width: 18, backgroundColor: glass.content },
  dotIdle: { width: 7, backgroundColor: 'rgba(255,255,255,0.45)' },
  body: { paddingHorizontal: 10, paddingTop: 12, gap: 10 },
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
  likeButton: { height: 52, borderRadius: 999, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  likeText: { ...font('extrabold', 16) },
  dimmed: { opacity: 0.45 },
  note: { ...font('medium', 13, 18), textAlign: 'center' },
  card: { borderRadius: 22, borderWidth: 1, padding: 18, gap: 10 },
  chipsCard: { gap: 12 },
  commentsCard: { paddingRight: 14, paddingBottom: 14, gap: 16 },
  label: { ...font('bold', 12), letterSpacing: 1, textTransform: 'uppercase' },
  bio: { ...font('semibold', 18, 26) },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { height: 36, paddingHorizontal: 13, borderRadius: 999, borderWidth: 1, justifyContent: 'center' },
  chipText: { ...font('semibold', 14) },
  thread: { gap: 16 },
  comment: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  reply: { paddingLeft: 46 },
  commentBody: { flex: 1, minWidth: 0 },
  commentText: { ...font('medium', 14, 20) },
  author: { ...font('bold', 14, 20) },
  commentMeta: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 4 },
  meta: { ...font('semibold', 12) },
  action: { ...font('extrabold', 12) },
  iconButton: { width: 32, height: 32, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  composer: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingTop: 30, paddingHorizontal: 10 },
  replying: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    alignSelf: 'flex-start',
    maxWidth: '100%',
    minHeight: 36,
    paddingLeft: 14,
    borderRadius: 999,
    borderWidth: 1,
    marginBottom: 8,
  },
  replyingText: { ...font('semibold', 13), flexShrink: 1 },
  replyingClose: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  inputRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  inputPill: { flex: 1, minHeight: 48, borderRadius: 24, borderWidth: 1, paddingHorizontal: 16, justifyContent: 'center' },
  input: { ...font('medium', 15, 20), paddingTop: 13, paddingBottom: 13, maxHeight: 120 },
  send: {
    width: 48,
    height: 48,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOpacity: 0.35,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
});
