const { getSentryExpoConfig } = require('@sentry/react-native/metro');

// Expo's default config, plus the debug IDs Sentry uses to match a report's
// stack trace to its source map.
/** @type {import('expo/metro-config').MetroConfig} */
const config = getSentryExpoConfig(__dirname);

module.exports = config;
