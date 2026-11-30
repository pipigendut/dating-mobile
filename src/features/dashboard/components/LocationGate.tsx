import React from 'react';
import { ActivityIndicator, Platform, StyleSheet, Text, View } from 'react-native';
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

/**
 * In a browser there is no settings page to open: the copy says where to
 * allow location on the phone it runs on, and the button checks again.
 */
function webCopy(status: LocationGateStatus): Copy | undefined {
  const ua = typeof navigator === 'undefined' ? '' : navigator.userAgent;
  const iPhone = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && typeof document !== 'undefined' && 'ontouchend' in document);
  const android = /Android/.test(ua);
  if (status === 'blocked') {
    return {
      title: 'Location is off for Swipee',
      text: iPhone
        ? 'On your iPhone, open Settings › Privacy & Security › Location Services, turn it on, and set Safari Websites to “While Using the App”. Then come back and try again.'
        : android
          ? 'Tap the lock or ⋮ menu › Site settings › Location › Allow (for the installed app: long-press its icon › App info › Permissions › Location). Make sure your phone’s location is on, then try again.'
          : 'Allow location for this site in your browser’s site settings, then try again.',
      action: 'Try again',
    };
  }
  if (status === 'services_off') {
    return {
      title: 'Location isn’t available here',
      text: 'This browser can’t share your location. Open Swipee over https in Safari or Chrome, then try again.',
      action: 'Try again',
    };
  }
  return undefined;
}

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
  const copy = (Platform.OS === 'web' && webCopy(status)) || COPY[status];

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
