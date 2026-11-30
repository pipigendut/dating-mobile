import React, { useState } from 'react';
import { Image, StyleSheet, TouchableOpacity, type ImageStyle, type StyleProp } from 'react-native';

import { useTheme } from '../hooks/useTheme';
import { getImageSource } from '../utils/image';
import { PhotoViewer } from './PhotoViewer';

/**
 * A profile's photos, opened full screen to zoom. Render `viewer` once in the
 * screen and call `open(i)` from any photo of the list.
 */
export function usePhotoViewer(photos: string[]) {
  const [viewing, setViewing] = useState<number | null>(null);
  return {
    open: (index: number) => setViewing(index),
    viewer: <PhotoViewer photos={photos} index={viewing} onClose={() => setViewing(null)} />,
  };
}

/**
 * One photo of a profile, in the page under the hero: 4:5, full width less
 * the gutters, and a tap opens it full screen.
 */
export function ProfilePhoto({
  url,
  width,
  onOpen,
  style,
}: {
  url: string;
  width: number;
  onOpen: () => void;
  style?: StyleProp<ImageStyle>;
}) {
  const { colors } = useTheme();
  return (
    <TouchableOpacity activeOpacity={0.9} onPress={onOpen} accessibilityRole="imagebutton" accessibilityLabel="Open photo full screen">
      <Image
        source={getImageSource(url)}
        style={[styles.photo, { width, height: width * 1.25, backgroundColor: colors.surface2 }, style]}
      />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  photo: { borderRadius: 24, resizeMode: 'cover' },
});
