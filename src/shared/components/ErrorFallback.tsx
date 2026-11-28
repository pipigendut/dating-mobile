import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';

/**
 * Shown when a screen crashes while rendering; the error has been reported.
 * Plain styles on purpose: the theme itself may be what broke.
 */
export default function ErrorFallback({ resetError }: { resetError: () => void }) {
  return (
    <View style={styles.container} accessibilityRole="alert">
      <Text style={styles.title}>Something went wrong</Text>
      <Text style={styles.body}>{"We've been told about it. Try again, and if it keeps happening, restart the app."}</Text>
      <TouchableOpacity style={styles.button} onPress={resetError} accessibilityRole="button">
        <Text style={styles.buttonText}>Try again</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, backgroundColor: '#ffffff' },
  title: { fontSize: 20, fontWeight: '700', color: '#1f1a1a', marginBottom: 8, textAlign: 'center' },
  body: { fontSize: 15, lineHeight: 22, color: '#5c5350', textAlign: 'center', marginBottom: 24 },
  button: { backgroundColor: '#df2c2c', borderRadius: 999, paddingVertical: 12, paddingHorizontal: 28 },
  buttonText: { color: '#ffffff', fontSize: 15, fontWeight: '600' },
});
