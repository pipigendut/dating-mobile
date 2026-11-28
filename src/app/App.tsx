import 'react-native-gesture-handler';
import React from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { NavigationContainer, DarkTheme, DefaultTheme } from '@react-navigation/native';
import AppNavigator from './navigation/AppNavigator';
import { StatusBar } from 'expo-status-bar';
import ToastContainer from '../shared/components/ui/ToastContainer';
import AlertHost from '../shared/alert/AlertHost';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { WebSocketProvider } from './providers/WebSocketProvider';
import { useTheme } from '../shared/hooks/useTheme';
import NotificationHandler from '../shared/components/NotificationHandler';
import AppServiceWorker from '../shared/components/AppServiceWorker';
import ReportSheet from '../shared/components/ReportSheet';
import FloatingEventButton from '../features/events/components/FloatingEventButton';
import LinkHandler from './LinkHandler';
import StoreIdentity from '../services/purchases/StoreIdentity';
import ErrorFallback from '../shared/components/ErrorFallback';
import UpdateRequiredScreen from '../shared/components/UpdateRequiredScreen';
import { useUpdateRequired } from '../utils/updateRequired';
import { Sentry } from '../lib/sentry';
import {
  useFonts,
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
} from '@expo-google-fonts/plus-jakarta-sans';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 minutes
      gcTime: 10 * 60 * 1000, // 10 minutes
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

// Inner component so useTheme() can access the theme store (must be inside SafeAreaProvider)
function ThemedNavigationContainer() {
  const { colors, isDark } = useTheme();

  const navTheme = {
    ...(isDark ? DarkTheme : DefaultTheme),
    colors: {
      ...(isDark ? DarkTheme.colors : DefaultTheme.colors),
      background: colors.background,
      card: colors.surface,
      text: colors.text,
      border: colors.border,
    },
  };

  return (
    <NavigationContainer theme={navTheme}>
      <AppNavigator />
      <NotificationHandler />
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <LinkHandler />
      <StoreIdentity />
      <FloatingEventButton />
      <ReportSheet />
      <ToastContainer />
      <AlertHost />
      <AppServiceWorker />
    </NavigationContainer>
  );
}

function App() {
  const [fontsLoaded] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });
  const updateUrl = useUpdateRequired();
  // A moment on the splash screen rather than text jumping to another font.
  if (!fontsLoaded) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      {/* A crash while rendering is reported and shows a way back. */}
      <Sentry.ErrorBoundary fallback={({ resetError }) => <ErrorFallback resetError={resetError} />}>
        <SafeAreaProvider>
          <KeyboardProvider statusBarTranslucent navigationBarTranslucent>
            <QueryClientProvider client={queryClient}>
              {/* The socket provider stays mounted: it closes the socket while an update is required. */}
              <WebSocketProvider>
                {/* A build the server turns away shows only the update screen. */}
                {updateUrl !== null ? <UpdateRequiredScreen updateUrl={updateUrl} /> : <ThemedNavigationContainer />}
              </WebSocketProvider>
            </QueryClientProvider>
          </KeyboardProvider>
        </SafeAreaProvider>
      </Sentry.ErrorBoundary>
    </GestureHandlerRootView>
  );
}

// Reports native crashes and errors at the root (see src/lib/sentry.ts).
export default Sentry.wrap(App);
