import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { MapPin, MapPinOff } from 'lucide-react-native';

import { Button } from '../../../shared/components/ui/Button';
import { useTheme } from '../../../shared/hooks/useTheme';
import { font, radius } from '../../../shared/theme/theme';
import type { LocationGateStatus } from '../hooks/useLocationGate';

interface Copy {
  title: string;
  text: string;
  action: string;
}

const COPY: Partial<Record<LocationGateStatus, Copy>> = {
  ask: {
    title: 'See who’s nearby',
    text: 'Swipee shows people close to you. Allow your location to start discovering.',
    action: 'Allow location',
  },
  blocked: {
    title: 'Location is off for Swipee',
    text: 'Turn on location for Swipee in Settings to see people close to you.',
    action: 'Open settings',
  },
  services_off: {
    title: 'Location services are off',
    text: 'Turn on location services on your phone, then come back.',
    action: 'Try again',
  },
  unavailable: {
    title: 'We couldn’t find you',
    text: 'Your phone didn’t share a position. Move near a window or check your connection, then try again.',
    action: 'Try again',
  },
};

interface Props {
  status: LocationGateStatus;
  onAllow: () => void;
  onRetry: () => void;
  onOpenSettings: () => void;
}

/**
 * Where the cards go until discovery has the user's location: what is
 * missing and the one thing to do about it.
 */
export function LocationGate({ status, onAllow, onRetry, onOpenSettings }: Props) {
  const { colors } = useTheme();
  const copy = COPY[status];

  if (!copy) {
    return (
      <View style={styles.center} accessibilityLiveRegion="polite">
        <ActivityIndicator color={colors.primary} />
        <Text style={[styles.text, { color: colors.textSecondary }]}>Finding your location…</Text>
      </View>
    );
  }

  const onPress = status === 'ask' ? onAllow : status === 'blocked' ? onOpenSettings : onRetry;
  const Icon = status === 'ask' ? MapPin : MapPinOff;
  return (
    <View style={styles.center}>
      <View style={[styles.tile, { backgroundColor: colors.primarySoft }]}>
        <Icon size={34} color={colors.primaryText} strokeWidth={2.2} />
      </View>
      <Text style={[styles.title, { color: colors.text }]} accessibilityRole="header">
        {copy.title}
      </Text>
      <Text style={[styles.text, { color: colors.textSecondary }]}>{copy.text}</Text>
      <Button title={copy.action} onPress={onPress} style={styles.button} />
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    gap: 14,
  },
  tile: {
    width: 84,
    height: 84,
    borderRadius: radius.card,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  title: {
    ...font('extrabold', 24, 30),
    textAlign: 'center',
  },
  text: {
    ...font('medium', 15, 22),
    textAlign: 'center',
  },
  button: {
    alignSelf: 'stretch',
    marginTop: 10,
  },
});
