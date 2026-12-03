/**
 * The Turnstile widget on the web app, rendered with Cloudflare's script. It
 * stays out of sight unless Cloudflare wants the user to tap
 * ("interaction-only").
 */
import React, { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { TURNSTILE_SITE_KEY, type TurnstileSlot } from './turnstileSlot';

interface TurnstileApi {
  render(container: HTMLElement, options: Record<string, unknown>): string;
  reset(widgetId: string): void;
  remove(widgetId: string): void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

let loading: Promise<TurnstileApi> | null = null;

function loadTurnstile(): Promise<TurnstileApi> {
  loading ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    script.onload = () => resolve(window.turnstile!);
    script.onerror = () => {
      script.remove();
      loading = null;
      reject(new Error('Turnstile could not load'));
    };
    document.head.appendChild(script);
  });
  return loading;
}

export default function TurnstileWidget({ slot }: { slot: TurnstileSlot }) {
  const host = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!TURNSTILE_SITE_KEY) return;
    let live = true;
    let widgetId: string | undefined;
    let turnstile: TurnstileApi | undefined;
    loadTurnstile()
      .then((api) => {
        if (!live || !host.current) return;
        turnstile = api;
        widgetId = api.render(host.current, {
          sitekey: TURNSTILE_SITE_KEY,
          appearance: 'interaction-only',
          callback: (token: string) => slot.solved(token),
          'expired-callback': () => slot.expired(),
          'error-callback': () => {
            slot.failed();
            return true;
          },
        });
        slot.attach(() => api.reset(widgetId!));
      })
      .catch(() => slot.failed());
    return () => {
      live = false;
      slot.detach();
      if (turnstile && widgetId !== undefined) turnstile.remove(widgetId);
    };
  }, [slot]);

  if (!TURNSTILE_SITE_KEY) return null;

  // react-native-web hands the DOM element to the ref.
  const hostRef = (el: View | null) => {
    host.current = el as unknown as HTMLElement | null;
  };
  return <View ref={hostRef} style={styles.host} />;
}

const styles = StyleSheet.create({
  host: { alignItems: 'center' },
});
