import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { MapPin } from 'lucide-react-native';

import type { EventSummary } from '../../../services/api/event';
import { formatEventRange, STATUS_LABEL } from '../format';
import { textOn } from '../theme';

/** An event in a list, in its own colors. */
export default function EventCard({
  event,
  onPress,
  footer,
}: {
  event: EventSummary;
  onPress?: () => void;
  footer?: React.ReactNode;
}) {
  const fg = textOn(event.primary_color);
  return (
    <TouchableOpacity
      activeOpacity={onPress ? 0.85 : 1}
      disabled={!onPress}
      onPress={onPress}
      style={[styles.card, { backgroundColor: event.secondary_color }]}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={event.title}
    >
      {event.cover_url ? (
        <Image source={{ uri: event.cover_url }} style={styles.cover} />
      ) : (
        <View style={[styles.cover, { backgroundColor: event.primary_color }]} />
      )}
      <View style={[styles.band, { backgroundColor: event.primary_color }]}>
        <Text style={[styles.title, { color: fg }]} numberOfLines={1}>
          {event.title}
        </Text>
        <Text style={[styles.status, { color: fg, borderColor: fg }]}>{STATUS_LABEL[event.status]}</Text>
      </View>
      <View style={styles.body}>
        <Text style={[styles.meta, { color: textOn(event.secondary_color) }]}>
          {formatEventRange(event.starts_at, event.ends_at)}
        </Text>
        {!!event.location && (
          <View style={styles.row}>
            <MapPin size={13} color={textOn(event.secondary_color)} />
            <Text style={[styles.meta, { color: textOn(event.secondary_color) }]} numberOfLines={1}>
              {event.location}
            </Text>
          </View>
        )}
        {footer}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 18, overflow: 'hidden', marginBottom: 14 },
  cover: { width: '100%', height: 120 },
  band: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingVertical: 10 },
  title: { flex: 1, fontSize: 17, fontWeight: '700' },
  status: { fontSize: 11, fontWeight: '700', borderWidth: 1, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2 },
  body: { paddingHorizontal: 14, paddingVertical: 10, gap: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  meta: { fontSize: 13 },
});
