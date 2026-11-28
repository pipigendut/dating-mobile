if (__DEV__) {
  import('./src/shared/config/reactotron');
}
// Silence RN Firebase namespaced warnings as the modular migration is in progress
globalThis.RNFB_SILENCE_MODULAR_DEPRECATION_WARNINGS = true;
import { registerRootComponent } from 'expo';
import { initSentry } from './src/lib/sentry';
import { trackSentryUser } from './src/lib/sentryUser';
import { NotifeeService } from './src/services/notifications/NotifeeService';

import App from './src/app/App';

// Before the first render, so errors while the app starts are reported too.
initSentry();
trackSentryUser();

// Notifee needs a background handler registered at the root, or it warns.
// Navigation is unavailable here — routing happens via FCM's onNotificationOpenedApp.
NotifeeService.registerBackgroundHandler((data) => {
  console.log('[Notifee BG] Notification pressed:', data);
});

// registerRootComponent calls AppRegistry.registerComponent('main', () => App).
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately
registerRootComponent(App);

