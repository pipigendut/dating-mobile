import * as WebBrowser from 'expo-web-browser';
import { WEB_URL } from './appLinks';

/** The Terms of Service and Privacy Policy, written in the dashboard and built into the website (scripts/write-pages.js); linked from sign-in, Settings and where a subscription is sold. */
export const TERMS_URL = `${WEB_URL}/terms`;
export const PRIVACY_URL = `${WEB_URL}/privacy`;
/** The Help & Support page, written in the dashboard and built into the website (scripts/write-pages.js). */
export const HELP_URL = `${WEB_URL}/help`;

/** Opens one of these pages in the in-app browser (Safari View Controller, Chrome Custom Tabs; a new tab on the web), over the app. */
export function openPage(url: string) {
  WebBrowser.openBrowserAsync(url).catch((err) => console.error("Couldn't load page", err));
}
