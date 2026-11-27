import React, { useEffect, useState } from 'react';
import { StyleProp, StyleSheet, Text, TouchableOpacity, View, ViewStyle } from 'react-native';
import { Play } from 'lucide-react-native';
import { useVideoPlayer, VideoView } from 'expo-video';
import { font, glass } from '../../../shared/theme/theme';

interface ChatVideoProps {
  uri: string;
  /** width / height of the video, when known. */
  aspectRatio?: number;
  durationMs?: number;
  /** Called when the video cannot be loaded, e.g. its signed URL has expired. */
  onError?: () => void;
  /** Lets a bubble that clips its content drop the tile's own corners. */
  style?: StyleProp<ViewStyle>;
}

const formatDuration = (ms: number): string => {
  const totalSeconds = Math.round(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
};

/**
 * Plays inside the chat bubble with the platform's controls (including
 * fullscreen). Mounted only once the user taps the video, so a list full of
 * videos does not create a player, or start downloading, for each of them.
 */
const InlinePlayer = ({ uri, aspectRatio, onError, style }: { uri: string; aspectRatio: number; onError?: () => void; style?: StyleProp<ViewStyle> }) => {
  const player = useVideoPlayer(uri, (p) => {
    p.loop = false;
    p.play();
  });

  useEffect(() => {
    const subscription = player.addListener('statusChange', ({ status }) => {
      if (status === 'error') onError?.();
    });
    return () => subscription.remove();
  }, [player, onError]);

  return (
    <VideoView
      player={player}
      style={[styles.frame, style, { aspectRatio }]}
      nativeControls
      contentFit="contain"
      fullscreenOptions={{ enable: true }}
    />
  );
};

/** A video attachment: a tappable tile that turns into an inline player. */
export const ChatVideo = ({ uri, aspectRatio, durationMs, onError, style }: ChatVideoProps) => {
  const [isOpen, setIsOpen] = useState(false);
  // Keep very tall or very wide videos within a sensible bubble shape.
  const ratio = Math.min(Math.max(aspectRatio || 16 / 9, 0.6), 1.9);

  if (isOpen) {
    return <InlinePlayer uri={uri} aspectRatio={ratio} onError={onError} style={style} />;
  }

  return (
    <TouchableOpacity
      style={[styles.frame, styles.tile, style, { aspectRatio: ratio }]}
      onPress={() => setIsOpen(true)}
      accessibilityRole="button"
      accessibilityLabel="Play video"
    >
      <View style={styles.playCircle}>
        <Play color={glass.content} size={26} fill={glass.content} />
      </View>
      <Text style={styles.label}>{durationMs ? formatDuration(durationMs) : 'Video'}</Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  frame: {
    width: 220,
    borderRadius: 12,
    marginBottom: 4,
    overflow: 'hidden',
    backgroundColor: '#111827',
  },
  tile: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  playCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingLeft: 3,
  },
  label: {
    ...font('semibold', 12),
    color: glass.content,
    marginTop: 8,
  },
});

export default ChatVideo;
