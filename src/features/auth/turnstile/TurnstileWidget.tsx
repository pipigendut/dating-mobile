/**
 * The Turnstile widget on the phones. Turnstile runs only in a browser, so it
 * loads in a WebView whose page claims the web app's address: the widget's
 * allowed hostnames list that domain. It stays out of sight unless Cloudflare
 * wants the user to tap ("interaction-only").
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import { WEB_URL } from '../../../lib/appLinks';
import { TURNSTILE_SITE_KEY, type TurnstileSlot } from './turnstileSlot';

/** The widget is 65 px tall when it asks for a tap. */
const SHOWN_HEIGHT = 72;

type WidgetMessage =
  | { type: 'token'; token: string }
  | { type: 'expired' }
  | { type: 'error'; code: string }
  | { type: 'interactive'; shown: boolean };

const page = (siteKey: string) => `<!DOCTYPE html>
<html><head>
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>html,body{margin:0;background:transparent}body{display:flex;justify-content:center}</style>
<script>
function post(m) { window.ReactNativeWebView.postMessage(JSON.stringify(m)); }
var widget;
function onTurnstileLoad() {
  widget = turnstile.render('#widget', {
    sitekey: ${JSON.stringify(siteKey)},
    appearance: 'interaction-only',
    callback: function (token) { post({ type: 'token', token: token }); },
    'expired-callback': function () { post({ type: 'expired' }); },
    'error-callback': function (code) { post({ type: 'error', code: String(code) }); return true; },
    'before-interactive-callback': function () { post({ type: 'interactive', shown: true }); },
    'after-interactive-callback': function () { post({ type: 'interactive', shown: false }); }
  });
}
function resetTurnstile() { if (widget !== undefined) turnstile.reset(widget); }
</script>
<script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=onTurnstileLoad"
  onerror="post({ type: 'error', code: 'load' })"></script>
</head><body><div id="widget"></div></body></html>`;

export default function TurnstileWidget({ slot }: { slot: TurnstileSlot }) {
  const webView = useRef<WebView>(null);
  const [shown, setShown] = useState(false);
  const html = useMemo(() => page(TURNSTILE_SITE_KEY), []);

  useEffect(() => {
    slot.attach(() => webView.current?.injectJavaScript('resetTurnstile(); true;'));
    return () => slot.detach();
  }, [slot]);

  if (!TURNSTILE_SITE_KEY) return null;

  const onMessage = (event: WebViewMessageEvent) => {
    const message = JSON.parse(event.nativeEvent.data) as WidgetMessage;
    switch (message.type) {
      case 'token':
        setShown(false);
        slot.solved(message.token);
        break;
      case 'expired':
        slot.expired();
        break;
      case 'error':
        slot.failed();
        break;
      case 'interactive':
        setShown(message.shown);
        break;
    }
  };

  return (
    <View style={[styles.frame, { height: shown ? SHOWN_HEIGHT : 0 }]}>
      <WebView
        ref={webView}
        source={{ html, baseUrl: WEB_URL }}
        originWhitelist={['*']}
        javaScriptEnabled
        domStorageEnabled
        scrollEnabled={false}
        onMessage={onMessage}
        // The widget's links (privacy, help) open in the browser, not here.
        onShouldStartLoadWithRequest={(request) => {
          if (request.isTopFrame === false || request.url.startsWith('about:') || request.url.startsWith(WEB_URL)) return true;
          void Linking.openURL(request.url);
          return false;
        }}
        // iOS may end a WebView's process in the background; start the check again.
        onContentProcessDidTerminate={() => webView.current?.reload()}
        style={styles.webView}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { overflow: 'hidden' },
  webView: { height: SHOWN_HEIGHT, backgroundColor: 'transparent' },
});
