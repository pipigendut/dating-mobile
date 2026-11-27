import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, Modal, Animated } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Heart, MessageCircle, X } from 'lucide-react-native';
import { DEFAULT_IMAGES } from '../../../shared/constants/images';
import { getImageSource } from '../../../shared/utils/image';
import { useTheme } from '../../../shared/hooks/useTheme';
import { font, glass, radius } from '../../../shared/theme/theme';
import { GlassButton } from '../../../shared/components/ui/Glass';
import GroupGridPhoto from './GroupLikeGrid';

interface MatchModalProps {
  isVisible: boolean;
  onClose: () => void;
  userPhoto?: string;
  matchedUserPhoto: string;
  matchedUserName: string;
  onSendMessage?: () => void;
  isGroup?: boolean;
  matchedEntityPhotos?: string[];
}

/** "It's a match": their photo fills the screen, both avatars and what to do next sit on it. */
export default function MatchModal({
  isVisible,
  onClose,
  userPhoto,
  matchedUserPhoto,
  matchedUserName,
  onSendMessage,
  isGroup,
  matchedEntityPhotos,
}: MatchModalProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const scaleAnim = useRef(new Animated.Value(0)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const userPhotoPos = useRef(new Animated.Value(-100)).current;
  const matchPhotoPos = useRef(new Animated.Value(100)).current;

  useEffect(() => {
    if (isVisible) {
      Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 4,
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
        Animated.spring(userPhotoPos, {
          toValue: 0,
          friction: 6,
          useNativeDriver: true,
        }),
        Animated.spring(matchPhotoPos, {
          toValue: 0,
          friction: 6,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      scaleAnim.setValue(0);
      opacityAnim.setValue(0);
      userPhotoPos.setValue(-100);
      matchPhotoPos.setValue(100);
    }
  }, [isVisible]);

  const groupPhotos = isGroup && matchedEntityPhotos && matchedEntityPhotos.length > 0 ? matchedEntityPhotos : null;

  return (
    <Modal visible={isVisible} transparent animationType="none" statusBarTranslucent onRequestClose={onClose}>
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        {groupPhotos ? (
          <GroupGridPhoto photos={groupPhotos} style={StyleSheet.absoluteFill} />
        ) : (
          <Image
            source={getImageSource(matchedUserPhoto, DEFAULT_IMAGES.SWIPE_PLACEHOLDER)}
            style={styles.backdrop}
            accessibilityIgnoresInvertColors
          />
        )}
        {/* Fixed dark ends in both themes: the white text and glass sit on the photo, not the page. */}
        <LinearGradient
          colors={['rgba(15,16,19,0.55)', 'rgba(15,16,19,0.1)', 'rgba(127,29,29,0.55)', '#0F1013']}
          locations={[0, 0.3, 0.62, 1]}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        />

        <GlassButton
          size={44}
          style={[styles.close, { top: insets.top + 12 }]}
          onPress={onClose}
          accessibilityLabel="Close"
        >
          <X size={20} color={glass.content} strokeWidth={2.6} />
        </GlassButton>

        <Animated.View style={[styles.content, { bottom: insets.bottom + 36, opacity: opacityAnim }]}>
          <Animated.View style={[styles.avatars, { transform: [{ scale: scaleAnim }] }]}>
            <Animated.View style={[styles.avatar, { transform: [{ translateX: userPhotoPos }] }]}>
              <Image source={getImageSource(userPhoto, DEFAULT_IMAGES.USER_AVATAR)} style={styles.avatarImage} />
            </Animated.View>
            <View style={[styles.heart, { backgroundColor: colors.primary }]}>
              <Heart size={20} color={glass.content} fill={glass.content} />
            </View>
            <Animated.View style={[styles.avatar, { transform: [{ translateX: matchPhotoPos }] }]}>
              {groupPhotos ? (
                <GroupGridPhoto photos={groupPhotos} style={styles.avatarImage} />
              ) : (
                <Image source={getImageSource(matchedUserPhoto)} style={styles.avatarImage} />
              )}
            </Animated.View>
          </Animated.View>

          <Text style={styles.label}>New match</Text>
          <Text style={styles.title} accessibilityRole="header">
            You and {matchedUserName} like each other
          </Text>

          <View style={styles.buttons}>
            <TouchableOpacity
              style={[styles.message, { backgroundColor: colors.primary, shadowColor: colors.primary }]}
              onPress={() => {
                onSendMessage?.();
                onClose();
              }}
              accessibilityRole="button"
              accessibilityLabel="Send a message"
            >
              <MessageCircle size={20} color={glass.content} strokeWidth={2.2} />
              <Text style={styles.messageText}>Send a message</Text>
            </TouchableOpacity>

            <GlassButton size={52} style={styles.keepSwiping} onPress={onClose} accessibilityLabel="Keep swiping">
              <Text style={styles.keepSwipingText}>Keep swiping</Text>
            </GlassButton>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  close: {
    position: 'absolute',
    right: 16,
  },
  content: {
    position: 'absolute',
    left: 24,
    right: 24,
    alignItems: 'center',
    gap: 16,
  },
  avatars: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 3,
    borderColor: glass.content,
    overflow: 'hidden',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  heart: {
    width: 46,
    height: 46,
    marginHorizontal: -12,
    zIndex: 1,
    borderRadius: 23,
    borderWidth: 3,
    borderColor: glass.content,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    ...font('extrabold', 13),
    letterSpacing: 1.4,
    textTransform: 'uppercase',
    color: '#FCA5A5',
  },
  title: {
    ...font('extrabold', 38, 44),
    letterSpacing: -1,
    textAlign: 'center',
    color: glass.content,
  },
  buttons: {
    width: '100%',
    gap: 10,
    marginTop: 10,
  },
  message: {
    height: 56,
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    elevation: 8,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
  },
  messageText: {
    ...font('extrabold', 17),
    color: glass.content,
  },
  keepSwiping: {
    width: '100%',
  },
  keepSwipingText: {
    ...font('bold', 16),
    color: glass.content,
  },
});
