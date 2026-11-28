import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

import { font } from '../../../shared/theme/theme';
import { useEventContext } from '../EventThemeContext';

/** A round photo, or the initial on the event's primary color. */
export default function PersonAvatar({ name, uri, size = 40 }: { name: string; uri?: string; size?: number }) {
  const { theme } = useEventContext();
  const shape = { width: size, height: size, borderRadius: size / 2 };
  if (uri) return <Image source={{ uri }} style={shape} accessibilityIgnoresInvertColors />;
  return (
    <View style={[shape, styles.fallback, { backgroundColor: theme.primary }]}>
      <Text style={[font('extrabold', Math.round(size * 0.4)), { color: theme.onPrimary }]}>{(name || '?')[0].toUpperCase()}</Text>
    </View>
  );
}

const styles = StyleSheet.create({ fallback: { alignItems: 'center', justifyContent: 'center' } });
