import { Linking, Platform } from 'react-native';

/** True for a phone or tablet user agent (an iPad asks for the desktop site but has touch). */
export function isPhoneUserAgent(userAgent: string, maxTouchPoints: number): boolean {
  return /Android|iPhone|iPad|iPod|Mobile/i.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1);
}

/** Whether the app runs on a phone, where an e-wallet app can be opened, rather than on a computer. */
export function onPhone(): boolean {
  if (Platform.OS !== 'web') return true;
  return isPhoneUserAgent(navigator.userAgent, navigator.maxTouchPoints ?? 0);
}

/**
 * Opens a payment page or an e-wallet app. On the web it replaces the app in
 * the same tab: the provider sends the user back to /payments/<order>.
 */
export function openPaymentPage(url: string) {
  if (Platform.OS === 'web') window.location.assign(url);
  else Linking.openURL(url);
}
