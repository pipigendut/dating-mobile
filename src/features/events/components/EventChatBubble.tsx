/** One message in an event chat, in the event's colors: text, or a photo / GIF that opens full screen. */
import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import type { Message } from '../../../services/api/chat';
import { sentAtText } from '../../../shared/utils/sentAt';
import { font } from '../../../shared/theme/theme';
import type { EventTheme } from '../theme';

interface Props {
  item: Message;
  myId: string;
  name: string;
  theme: EventTheme;
  onView: (viewing: { url: string; title: string; subtitle: string }) => void;
  onMediaError: () => void;
}

export default function EventChatBubble({ item, myId, name, theme, onView, onMediaError }: Props) {
  const mine = item.sender_id === myId;
  const media = item.type === 'gif' ? item.content : item.media?.url;
  const ratio = item.media?.width && item.media?.height ? item.media.width / item.media.height : undefined;
  const isMedia = !!media && (item.type === 'image' || item.type === 'gif');
  return (
    <View style={[styles.bubbleRow, mine ? styles.right : styles.left]}>
      <View
        style={[
          styles.bubble,
          mine ? styles.mine : styles.theirs,
          isMedia && styles.mediaBubble,
          mine ? { backgroundColor: theme.primary } : { backgroundColor: theme.surface, borderColor: theme.border, borderWidth: 1 },
        ]}
      >
        {(item.type === 'image' || item.type === 'gif') && media ? (
          <TouchableOpacity
            activeOpacity={0.9}
            onPress={() => onView({ url: media, title: mine ? 'You' : name || 'Photo', subtitle: sentAtText(item.created_at) })}
            accessibilityRole="imagebutton"
            accessibilityLabel={mine ? 'Photo you sent. Open it' : `Photo from ${name}. Open it`}
          >
            <Image
              source={{ uri: media }}
              style={[styles.image, ratio ? { aspectRatio: ratio, height: undefined } : null]}
              onError={item.type === 'image' ? onMediaError : undefined}
            />
          </TouchableOpacity>
        ) : item.type === 'image' ? (
          <Text style={[styles.missing, { color: mine ? theme.onPrimary : theme.text }]}>Attachment unavailable</Text>
        ) : (
          <Text style={[styles.text, { color: mine ? theme.onPrimary : theme.text }]}>{item.content}</Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bubbleRow: { flexDirection: 'row' },
  right: { justifyContent: 'flex-end' },
  left: { justifyContent: 'flex-start' },
  bubble: { maxWidth: '76%', paddingHorizontal: 14, paddingVertical: 10 },
  mine: { borderTopLeftRadius: 22, borderTopRightRadius: 22, borderBottomLeftRadius: 22, borderBottomRightRadius: 6 },
  theirs: { borderTopLeftRadius: 22, borderTopRightRadius: 22, borderBottomLeftRadius: 6, borderBottomRightRadius: 22 },
  mediaBubble: { paddingHorizontal: 0, paddingVertical: 0, overflow: 'hidden' },
  image: { width: 200, height: 160 },
  text: { ...font('medium', 15, 21) },
  missing: { ...font('medium', 13), fontStyle: 'italic', opacity: 0.75 },
});
