import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

import { useEventContext } from '../EventThemeContext';

/** A round photo, or the initial on the event's primary color. */
export default function PersonAvatar({ name, uri, size = 40 }: { name: string; uri?: string; size?: number }) {
  const { theme } = useEventContext();
  const style = { width: size, height: size, borderRadius: size / 2 };
  if (uri) return <Image source={{ uri }} style={style} />;
  return (
    <View style={[style, styles.fallback, { backgroundColor: theme.primary }]}>
      <Text style={{ color: theme.onPrimary, fontWeight: '700', fontSize: size * 0.4 }}>{(name || '?')[0].toUpperCase()}</Text>
    </View>
  );
}

const styles = StyleSheet.create({ fallback: { alignItems: 'center', justifyContent: 'center' } });
