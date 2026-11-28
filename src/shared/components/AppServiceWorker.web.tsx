import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { RefreshCw, X } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../hooks/useTheme';
import { font, radius } from '../theme/theme';

// How often an open tab asks the server for a new version, besides when it
// comes back to the foreground.
const UPDATE_CHECK_MS = 60 * 60 * 1000;

/**
 * Registers public/sw.js (production builds only: in `expo start --web` it
 * would cache the dev server's bundles) and offers a reload when a new
 * version has installed. The new worker waits until Reload, so the open tab
 * keeps running the build it loaded.
 */
export default function AppServiceWorker() {
  const [waiting, setWaiting] = useState<ServiceWorker | null>(null);
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();

  useEffect(() => {
    if (__DEV__ || !('serviceWorker' in navigator)) return;
    const sw = navigator.serviceWorker;
    let registration: ServiceWorkerRegistration | undefined;

    // A worker that installed while an older one controls the page is an
    // update; the very first install has nothing to replace.
    const offer = (worker: ServiceWorker) => {
      if (sw.controller) setWaiting(worker);
    };
    const watch = (worker: ServiceWorker) => {
      worker.addEventListener('statechange', () => {
        if (worker.state === 'installed') offer(worker);
      });
    };

    const check = () => {
      if (document.visibilityState === 'visible') registration?.update().catch(() => {});
    };

    sw.register('/sw.js')
      .then((reg) => {
        registration = reg;
        if (reg.waiting) offer(reg.waiting);
        if (reg.installing) watch(reg.installing);
        reg.addEventListener('updatefound', () => {
          if (reg.installing) watch(reg.installing);
        });
      })
      .catch((e) => console.error('Service worker registration failed', e));

    const interval = setInterval(check, UPDATE_CHECK_MS);
    document.addEventListener('visibilitychange', check);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', check);
    };
  }, []);

  if (!waiting) return null;

  const reload = () => {
    navigator.serviceWorker.addEventListener('controllerchange', () => window.location.reload(), { once: true });
    waiting.postMessage({ type: 'SKIP_WAITING' });
  };

  return (
    <View
      accessibilityRole="alert"
      style={[styles.banner, { top: insets.top + 10, backgroundColor: colors.surface, borderColor: colors.border }]}
    >
      <Text style={[styles.message, { color: colors.text }]}>A new version is available</Text>
      <TouchableOpacity
        onPress={reload}
        accessibilityRole="button"
        style={[styles.reload, { backgroundColor: colors.primary }]}
      >
        <RefreshCw size={16} color={colors.white} />
        <Text style={[styles.reloadText, { color: colors.white }]}>Reload</Text>
      </TouchableOpacity>
      <TouchableOpacity
        onPress={() => setWaiting(null)}
        accessibilityRole="button"
        accessibilityLabel="Not now"
        hitSlop={10}
        style={styles.close}
      >
        <X size={18} color={colors.textSecondary} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    position: 'absolute',
    left: 16,
    right: 16,
    maxWidth: 480,
    marginHorizontal: 'auto',
    zIndex: 9998,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    paddingLeft: 18,
    paddingRight: 12,
    borderRadius: radius.section,
    borderWidth: 1,
    boxShadow: '0 12px 32px rgba(0, 0, 0, 0.35)',
  },
  message: {
    ...font('semibold', 14, 20),
    flex: 1,
  },
  reload: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 40,
    paddingHorizontal: 16,
    borderRadius: radius.pill,
  },
  reloadText: {
    ...font('extrabold', 14),
  },
  close: {
    padding: 4,
  },
});
