import React from 'react';
import { Image, Linking, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useTheme } from '../hooks/useTheme';
import { font, spacing } from '../theme/theme';
import { Button } from './ui/Button';

/**
 * The whole app while the server turns this build away
 * (docs/design/mockup-omi/UpdateRequired.html). The session is kept: after the
 * update the app opens signed in.
 */
export default function UpdateRequiredScreen({ updateUrl }: { updateUrl: string }) {
  const { colors, isDark } = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]} accessibilityRole="alert">
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <View style={styles.content}>
        <Image source={require('../../../assets/icon.png')} style={styles.icon} accessibilityLabel="Swipee" />
        <Text style={[styles.title, { color: colors.text }]}>Update Swipee</Text>
        <Text style={[styles.body, { color: colors.textSecondary }]}>
          A new version of Swipee is out. Update to keep using it.
        </Text>
        <Button title="Update" onPress={() => Linking.openURL(updateUrl)} style={styles.button} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  content: { width: '100%', maxWidth: 300, alignItems: 'center' },
  icon: { width: 96, height: 96, borderRadius: 26, marginBottom: spacing.lg },
  title: { ...font('extrabold', 26, 32), letterSpacing: -0.4, textAlign: 'center', marginBottom: 12 },
  body: { ...font('regular', 15, 22), textAlign: 'center' },
  button: { alignSelf: 'stretch', marginTop: 28 },
});
