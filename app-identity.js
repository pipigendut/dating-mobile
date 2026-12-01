// Who the app is on each platform and which pages a shared link opens.
// app.config.js builds the iOS and Android settings from it, and
// scripts/write-well-known.js the web's .well-known files, so the app and
// the website agree. src/lib/appLinks.ts reads the links.

const APP_IDS = {
  ios: { production: 'com.swipee.app', development: 'com.swipee.app.dev' },
  android: { production: 'com.swipee', development: 'com.swipee.dev' },
};

// Paths on the web app's domain; "/*" covers everything below.
const APP_LINK_PATHS = ['/event-invite/*', '/invite/*', '/events', '/events/*', '/redeem', '/payments/*', '/subscription'];

module.exports = { APP_IDS, APP_LINK_PATHS };
