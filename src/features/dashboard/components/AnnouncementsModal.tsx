import React, { useEffect, useRef, useState } from 'react';
import { Image, Modal, Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Carousel from 'react-native-reanimated-carousel';
import { X } from 'lucide-react-native';
import { Button } from '../../../shared/components/ui/Button';
import { GlassButton } from '../../../shared/components/ui/Glass';
import { useTheme } from '../../../shared/hooks/useTheme';
import { font, radius } from '../../../shared/theme/theme';
import { Announcement, useMarkAnnouncementSeen } from '../../../services/api/announcement';
import { AnnouncementTarget, parseAnnouncementTarget } from '../announcementTarget';

const SIDE = 24;
const INSET = 8;
const IMAGE_HEIGHT = 200;
const CLOSE = 36;

interface AnnouncementsModalProps {
  announcements: Announcement[];
  visible: boolean;
  onClose: () => void;
  /** Called once the popup is gone, so another modal can open in its place. */
  onOpenTarget: (target: AnnouncementTarget) => void;
}

export default function AnnouncementsModal({ announcements, visible, onClose, onOpenTarget }: AnnouncementsModalProps) {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const cardWidth = width - SIDE * 2;
  const markSeen = useMarkAnnouncementSeen();
  const [index, setIndex] = useState(0);
  const [heights, setHeights] = useState<Record<string, number>>({});
  const seen = useRef(new Set<string>());
  const afterClose = useRef<(() => void) | null>(null);

  const isCarousel = announcements.length > 1;
  const open = visible && announcements.length > 0;

  // Seen means it was on screen: the first one when the popup opens, the
  // others as they are swiped to. Once per showing.
  const see = (announcement: Announcement | undefined) => {
    if (!announcement || seen.current.has(announcement.id)) return;
    seen.current.add(announcement.id);
    markSeen.mutate(announcement.id);
  };

  useEffect(() => {
    if (!open) return;
    seen.current.clear();
    setIndex(0);
    see(announcements[0]);
    // Only when it opens; swiping marks the rest.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const runAfterClose = () => {
    const run = afterClose.current;
    afterClose.current = null;
    run?.();
  };

  const press = (target: AnnouncementTarget) => {
    afterClose.current = () => onOpenTarget(target);
    onClose();
    // iOS cannot present another modal until this one is dismissed (onDismiss
    // is iOS only); elsewhere it can go straight away.
    if (Platform.OS !== 'ios') runAfterClose();
  };

  // Every slide of the carousel takes the tallest one's height.
  const slideHeight = Math.max(0, ...announcements.map((a) => heights[a.id] ?? 0));
  const measured = announcements.every((a) => heights[a.id] !== undefined);

  const renderCard = (announcement: Announcement, fill: boolean) => {
    const target = parseAnnouncementTarget(announcement.cta_target);
    return (
      <View
        style={[
          styles.card,
          { width: cardWidth, backgroundColor: colors.surface, borderColor: colors.border },
          fill && { height: slideHeight },
        ]}
      >
        {announcement.image_url ? (
          <Image
            source={{ uri: announcement.image_url }}
            style={[styles.image, { backgroundColor: colors.surface2 }]}
            resizeMode="cover"
            accessibilityIgnoresInvertColors
          />
        ) : null}
        <View style={[styles.text, !announcement.image_url && styles.textOnly]}>
          <Text
            style={[styles.title, { color: colors.text }, !announcement.image_url && styles.titleBesideClose]}
            accessibilityRole="header"
          >
            {announcement.title}
          </Text>
          <Text style={[styles.body, { color: colors.textSecondary }]}>{announcement.body}</Text>
        </View>
        {target && announcement.cta_label ? (
          <Button title={announcement.cta_label} onPress={() => press(target)} style={styles.button} />
        ) : null}
      </View>
    );
  };

  return (
    <Modal
      visible={open}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
      onDismiss={runAfterClose}
    >
      <View style={styles.overlay}>
        <Pressable
          style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }]}
          onPress={onClose}
          accessibilityLabel="Close"
          accessibilityRole="button"
        />

        {isCarousel ? (
          <>
            {/* Laid out unseen, only to measure each card's height. */}
            <View style={styles.measure} pointerEvents="none" importantForAccessibility="no-hide-descendants">
              {announcements.map((a) => (
                <View
                  key={a.id}
                  onLayout={(e) => {
                    const h = Math.ceil(e.nativeEvent.layout.height);
                    setHeights((prev) => (prev[a.id] === h ? prev : { ...prev, [a.id]: h }));
                  }}
                >
                  {renderCard(a, false)}
                </View>
              ))}
            </View>
            {measured ? (
              <View accessibilityViewIsModal>
                <Carousel
                  width={cardWidth}
                  height={slideHeight}
                  data={announcements}
                  loop={false}
                  onSnapToItem={(i) => {
                    setIndex(i);
                    see(announcements[i]);
                  }}
                  renderItem={({ item }) => renderCard(item, true)}
                />
                <GlassButton size={CLOSE} style={styles.close} onPress={onClose} accessibilityLabel="Close">
                  <X size={16} color="#FFFFFF" strokeWidth={2.6} />
                </GlassButton>
                <View style={styles.dots} accessibilityLabel={`${index + 1} of ${announcements.length}`}>
                  {announcements.map((a, i) => (
                    <View
                      key={a.id}
                      style={[styles.dot, i === index && styles.dotActive]}
                    />
                  ))}
                </View>
              </View>
            ) : null}
          </>
        ) : announcements[0] ? (
          <View accessibilityViewIsModal>
            {renderCard(announcements[0], false)}
            <GlassButton size={CLOSE} style={styles.close} onPress={onClose} accessibilityLabel="Close">
              <X size={16} color="#FFFFFF" strokeWidth={2.6} />
            </GlassButton>
          </View>
        ) : null}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  measure: {
    position: 'absolute',
    opacity: 0,
  },
  card: {
    padding: INSET,
    paddingBottom: 20,
    gap: 18,
    borderRadius: radius.card,
    borderWidth: 1,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 24 },
    shadowOpacity: 0.5,
    shadowRadius: 30,
    elevation: 12,
  },
  image: {
    width: '100%',
    height: IMAGE_HEIGHT,
    borderRadius: radius.section,
  },
  text: {
    paddingHorizontal: 12,
    gap: 8,
  },
  textOnly: {
    paddingTop: 28,
  },
  title: {
    ...font('extrabold', 22, 28),
    letterSpacing: -0.3,
  },
  titleBesideClose: {
    paddingRight: CLOSE + 4,
  },
  body: {
    ...font('regular', 15, 22),
  },
  button: {
    width: 'auto',
    marginHorizontal: 12,
    marginTop: 'auto',
  },
  close: {
    position: 'absolute',
    top: 16,
    right: 16,
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
    marginTop: 16,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.35)',
  },
  dotActive: {
    width: 20,
    backgroundColor: '#FFFFFF',
  },
});
