import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useEventContext } from '../EventThemeContext';

/** A tab whose content comes in the next stage of the Events feature. */
export function pendingTab(title: string, text: string) {
  return function PendingTab() {
    const { theme } = useEventContext();
    return (
      <View style={[styles.center, { backgroundColor: theme.background }]}>
        <Text style={[styles.title, { color: theme.text }]}>{title}</Text>
        <Text style={[styles.text, { color: theme.textSecondary }]}>{text}</Text>
      </View>
    );
  };
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  title: { fontSize: 18, fontWeight: '700' },
  text: { fontSize: 14, textAlign: 'center', marginTop: 6 },
});
