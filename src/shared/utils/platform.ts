import { Platform } from 'react-native';

/** True in the browser (the web app), false in the iOS and Android apps. */
export const isWeb = Platform.OS === 'web';
