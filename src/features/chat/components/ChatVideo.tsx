import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Play } from 'lucide-react-native';
import { useVideoPlayer, VideoView } from 'expo-video';

interface ChatVideoProps {
  uri: string;
  /** width / height of the video, when known. */
  aspectRatio?: number;
  durationMs?: number;
  /** Called when the video cannot be loaded, e.g. its signed URL has expired. */
  onError?: () => void;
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
const InlinePlayer = ({ uri, aspectRatio, onError }: { uri: string; aspectRatio: number; onError?: () => void }) => {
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
      style={[styles.frame, { aspectRatio }]}
      nativeControls
      contentFit="contain"
      fullscreenOptions={{ enable: true }}
    />
  );
};

/** A video attachment: a tappable tile that turns into an inline player. */
export const ChatVideo = ({ uri, aspectRatio, durationMs, onError }: ChatVideoProps) => {
  const [isOpen, setIsOpen] = useState(false);
  // Keep very tall or very wide videos within a sensible bubble shape.
  const ratio = Math.min(Math.max(aspectRatio || 16 / 9, 0.6), 1.9);

  if (isOpen) {
    return <InlinePlayer uri={uri} aspectRatio={ratio} onError={onError} />;
  }

  return (
    <TouchableOpacity
      style={[styles.frame, styles.tile, { aspectRatio: ratio }]}
      onPress={() => setIsOpen(true)}
      accessibilityRole="button"
      accessibilityLabel="Play video"
    >
      <View style={styles.playCircle}>
        <Play color="#fff" size={26} fill="#fff" />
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
    color: '#fff',
    fontSize: 12,
    marginTop: 8,
  },
});

export default ChatVideo;
