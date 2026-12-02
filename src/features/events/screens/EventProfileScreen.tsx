import React, { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, Text, TouchableOpacity, useWindowDimensions, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ProfilePhoto, usePhotoViewer } from '../../../shared/components/ProfilePhotos';
import { eventInsideApi, useEventMutation, useEventProfile } from '../../../services/api/event';
import { apiMessage } from '../../../lib/apiError';
import { useReportStore } from '../../../store/useReportStore';
import { useUserStore } from '../../../store/useUserStore';
import EventCommentComposer from '../components/EventCommentComposer';
import EventCommentThread, { threadStyles } from '../components/EventCommentThread';
import EventProfileActions from '../components/EventProfileActions';
import EventProfileHero from '../components/EventProfileHero';
import EventStatusBar from '../components/EventStatusBar';
import { useEventContext } from '../EventThemeContext';
import { useCommentThread } from '../hooks/useCommentThread';
import { showAlert } from '../../../shared/alert/showAlert';
import { styles } from './EventProfileScreen.styles';

/**
 * A participant's profile inside the event: like, match, comments. Like the
 * profile in Swipe mode, the first photo is the hero and the others run down
 * the page between the sections; any photo opens full screen to zoom.
 */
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
  const thread = useCommentThread(event.id, entityId, me?.id);
  const { comments } = thread;
  const [composerHeight, setComposerHeight] = useState(0);
  const viewer = usePhotoViewer(p?.profile.photos?.map((ph) => ph.url) ?? []);

  const running = event.status === 'ongoing';
  const participant = event.my_role === 'participant';
  const isMe = p?.profile.id === me?.id;

  const like = useEventMutation(event.id, (liked: boolean) =>
    liked ? eventInsideApi.unlike(event.id, entityId).then(() => null) : eventInsideApi.like(event.id, entityId)
  );
  const openChat = useEventMutation(event.id, () => eventInsideApi.openChat(event.id, entityId));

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
  const photoView = (i: number) => (
    <ProfilePhoto key={photos[i].id} url={photos[i].url} width={width - 20} onOpen={() => viewer.open(i)} style={styles.photo} />
  );
  // A like never says whether it made a match: matches are revealed when the
  // event ends.
  const toggleLike = () =>
    like.mutate(p.liked_by_me, {
      onError: (err) => showAlert('Could not update', apiMessage(err, 'Please try again.')),
    });
  const chatWith = (conversationId: string) =>
    navigation.navigate('EventChat', {
      conversationId,
      name: p.profile.full_name,
      photo: photos[0]?.url,
      verified: p.profile.is_verified,
    });
  const message = () =>
    p.conversation_id
      ? chatWith(p.conversation_id)
      : openChat.mutate(undefined, {
          onSuccess: (res) => chatWith(res.conversation_id),
          onError: (err) => showAlert('Could not open the chat', apiMessage(err, 'Please try again.')),
        });

  const threadProps = {
    theme,
    ownerId: p.profile.id,
    myId: me?.id,
    canReply: running && participant,
    mention: thread.mention,
    onReply: thread.startReply,
    onDelete: thread.askDelete,
    onReport: thread.reportComment,
  };

  const hasPhotos = photos.length > 0;
  const composing = running && participant;

  return (
    <KeyboardAvoidingView style={[styles.fill, { backgroundColor: theme.background }]} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <EventStatusBar light={hasPhotos || theme.onPrimary === '#FFFFFF'} />
      <ScrollView
        contentContainerStyle={{ paddingBottom: composing ? composerHeight + 12 : insets.bottom + 24 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <EventProfileHero
          profile={p.profile}
          photos={photos}
          theme={theme}
          width={width}
          heroHeight={heroHeight}
          topInset={insets.top}
          isMe={isMe}
          onOpenPhoto={() => viewer.open(0)}
          onBack={() => navigation.goBack()}
          onReport={() => openReport({ entityId, name: p.profile.full_name, eventId: event.id })}
        />

        <View style={styles.body}>
          <EventProfileActions
            p={p}
            theme={theme}
            eventStatus={event.status}
            running={running}
            participant={participant}
            isMe={isMe}
            isLiking={like.isPending}
            isOpeningChat={openChat.isPending}
            onToggleLike={toggleLike}
            onMessage={message}
            onOpenMatchChat={() =>
              navigation.navigate('EventChat', {
                conversationId: p.match!.conversation_id,
                name: p.profile.full_name,
                photo: photos[0]?.url,
                verified: p.profile.is_verified,
              })
            }
          />

          {!!p.profile.bio && (
            <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Text style={[styles.label, { color: theme.textSecondary }]} accessibilityRole="header">
                About me
              </Text>
              <Text style={[styles.bio, { color: theme.text }]}>{p.profile.bio}</Text>
            </View>
          )}

          {photos.length > 1 && photoView(1)}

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

          {photos.slice(2).map((_, i) => photoView(i + 2))}

          <View style={[styles.card, styles.commentsCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={[styles.label, { color: theme.textSecondary }]} accessibilityRole="header">
              Comments ({comments?.total ?? 0})
            </Text>
            {comments?.items.length ? (
              comments.items.map((c) => <EventCommentThread key={c.id} comment={c} {...threadProps} />)
            ) : (
              <Text style={[threadStyles.commentText, { color: theme.textSecondary }]}>No comments yet.</Text>
            )}
          </View>
        </View>
      </ScrollView>

      {composing && (
        <EventCommentComposer
          theme={theme}
          bottomInset={insets.bottom}
          profileName={p.profile.full_name}
          replyTo={thread.replyTo}
          draft={thread.draft}
          setDraft={thread.setDraft}
          isSending={thread.isSending}
          onSubmit={thread.submit}
          onCancelReply={thread.cancelReply}
          onHeight={setComposerHeight}
        />
      )}
      {viewer.viewer}
    </KeyboardAvoidingView>
  );
}
