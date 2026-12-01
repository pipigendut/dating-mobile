import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Calendar, MapPin, Users } from 'lucide-react-native';

import { font, glass } from '../../../shared/theme/theme';
import type { EventSummary } from '../../../services/api/event';
import { formatEventRange, startsLabel } from '../format';
import { eventTheme } from '../theme';
import StatusPill from './StatusPill';

const SHADE_TOP = ['rgba(0,0,0,0.45)', 'rgba(0,0,0,0)'] as const;
const SHADE_BOTTOM = ['rgba(0,0,0,0)', 'rgba(0,0,0,0.4)', 'rgba(0,0,0,0.88)'] as const;

/**
 * An event in a list, in its own colors: when it starts (or that it is
 * happening now), whether you organize it, and how full it is.
 */
export default function EventCard({
  event,
  onPress,
  footer,
  large = false,
  organizer = false,
  count,
}: {
  event: EventSummary;
  onPress?: () => void;
  footer?: React.ReactNode;
  /** A taller cover and title, for a card shown on its own. */
  large?: boolean;
  /** You organize it: tagged Organizer. */
  organizer?: boolean;
  /** How many take part, shown against the quota. */
  count?: number;
}) {
  const theme = eventTheme(event.primary_color, event.secondary_color);
  const status = startsLabel(event.status, event.starts_at);
  const titleStyle = large ? styles.titleLarge : styles.title;

  return (
    <TouchableOpacity
      activeOpacity={onPress ? 0.85 : 1}
      disabled={!onPress}
      onPress={onPress}
      style={[styles.card, { backgroundColor: theme.background, borderColor: theme.border }]}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={`${event.title}, ${status}`}
    >
      {event.cover_url ? (
        <View style={[styles.cover, { height: large ? 170 : 150 }]}>
          <Image source={{ uri: event.cover_url }} style={StyleSheet.absoluteFill} accessibilityIgnoresInvertColors />
          <LinearGradient colors={SHADE_TOP} style={styles.shadeTop} pointerEvents="none" />
          <LinearGradient colors={SHADE_BOTTOM} locations={[0, 0.32, 1]} style={styles.shadeBottom} pointerEvents="none" />
          <View style={styles.coverPills}>
            <StatusPill
              label={status}
              color={glass.content}
              dotColor={theme.primary}
              live={event.status === 'ongoing'}
              style={styles.glassPill}
            />
            {organizer && <StatusPill label="Organizer" color={glass.content} withDot={false} style={styles.glassPill} />}
          </View>
          <Text style={[titleStyle, styles.coverTitle]} numberOfLines={2}>
            {event.title}
          </Text>
        </View>
      ) : (
        <View style={[styles.band, { backgroundColor: theme.primary }]}>
          <View style={styles.pills}>
            <StatusPill
              label={status}
              color={theme.onPrimary}
              live={event.status === 'ongoing'}
              style={[styles.smallPill, styles.outlinePill, { borderColor: theme.onPrimaryBorder }]}
            />
            {organizer && (
              <StatusPill
                label="Organizer"
                color={theme.onPrimary}
                withDot={false}
                style={[styles.smallPill, styles.outlinePill, { borderColor: theme.onPrimaryBorder }]}
              />
            )}
          </View>
          <Text style={[titleStyle, { color: theme.onPrimary }]} numberOfLines={2}>
            {event.title}
          </Text>
        </View>
      )}
      <View style={styles.body}>
        <View style={styles.row}>
          <Calendar size={16} color={theme.textSecondary} strokeWidth={2.2} />
          <Text style={[styles.meta, { color: theme.textSecondary }]} numberOfLines={1}>
            {formatEventRange(event.starts_at, event.ends_at)}
          </Text>
        </View>
        {!!(event.location || event.city) && (
          <View style={styles.row}>
            <MapPin size={16} color={theme.textSecondary} strokeWidth={2.2} />
            <Text style={[styles.meta, { color: theme.textSecondary }]} numberOfLines={1}>
              {[event.location, event.city].filter(Boolean).join(' · ')}
            </Text>
          </View>
        )}
        {count !== undefined && (
          <View style={styles.row}>
            <Users size={16} color={theme.textSecondary} strokeWidth={2.2} />
            <Text style={[styles.meta, { color: theme.textSecondary }]} numberOfLines={1}>
              {count} / {event.quota} people{count >= event.quota ? ' · Full' : ''}
            </Text>
          </View>
        )}
        {footer && <View style={styles.footer}>{footer}</View>}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 22, borderWidth: 1, overflow: 'hidden' },
  cover: { width: '100%', justifyContent: 'flex-end' },
  shadeTop: { position: 'absolute', left: 0, right: 0, top: 0, height: 70 },
  shadeBottom: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '75%' },
  glassPill: { backgroundColor: glass.background, borderWidth: 1, borderColor: glass.border, height: 26, paddingHorizontal: 10 },
  coverPills: { position: 'absolute', top: 12, left: 12, right: 12, flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  pills: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  coverTitle: { color: glass.content, marginHorizontal: 16, marginBottom: 12 },
  band: { paddingTop: 18, paddingBottom: 16, paddingHorizontal: 16, gap: 10, alignItems: 'flex-start' },
  smallPill: { height: 26, paddingHorizontal: 10 },
  outlinePill: { borderWidth: 1.5 },
  title: { ...font('extrabold', 22, 27), letterSpacing: -0.3 },
  titleLarge: { ...font('extrabold', 24, 29), letterSpacing: -0.3 },
  body: { paddingTop: 14, paddingBottom: 16, paddingHorizontal: 16, gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  meta: { ...font('semibold', 14), flex: 1 },
  footer: { marginTop: 8 },
});
