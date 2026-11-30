// Pull to refresh. On Android and iOS this is React Native's own; the web
// (react-native-web renders RefreshControl as a plain View, so pulling did
// nothing) gets RefreshControl.web.tsx. Screens import it from here.
export { RefreshControl } from 'react-native';
