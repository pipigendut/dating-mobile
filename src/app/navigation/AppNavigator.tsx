import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useUserStore } from '../../store/useUserStore';
import { authEvents } from '../../utils/authEvents';
import { useThemeStore } from '../../store/useThemeStore';
import { useTheme } from '../../shared/hooks/useTheme';
import { useNotificationStore } from '../../store/useNotificationStore';
import { FloatingTabBar } from './FloatingTabBar';

// Screens
import HomeScreen from '../../features/dashboard/screens/HomeScreen';
import LikesScreen from '../../features/dashboard/screens/LikesScreen';
import ChatScreen from '../../features/chat/screens/ChatScreen';
import ChatDetailScreen from '../../features/chat/screens/ChatDetailScreen';
import ProfileScreen from '../../features/profile/screens/ProfileScreen';
import EditProfileScreen from '../../features/profile/screens/EditProfileScreen';
import SettingsScreen from '../../features/profile/screens/SettingsScreen';
import NotificationSettingsScreen from '../../features/profile/screens/NotificationSettingsScreen';
import LoginScreen from '../../features/auth/screens/LoginScreen';
import OnboardingScreen from '../../features/onboarding/screens/OnboardingScreen';
import FaceVerificationScreen from '../../features/face-verification/screens/FaceVerificationScreen';
import GroupManagementScreen from '../../features/profile/screens/GroupManagementScreen';
import InviteAcceptScreen from '../../features/dashboard/screens/InviteAcceptScreen';
import EventsScreen from '../../features/events/screens/EventsScreen';
import EventModeScreen from '../../features/events/screens/EventModeScreen';
import EventInviteLinkScreen from '../../features/events/screens/EventInviteLinkScreen';
import EventCodeScreen from '../../features/events/screens/EventCodeScreen';
import EventsSectionScreen from '../../features/events/screens/EventsSectionScreen';
import CheckoutScreen from '../../features/payments/screens/CheckoutScreen';
import PayScreen from '../../features/payments/screens/PayScreen';
import PaymentResultScreen from '../../features/payments/screens/PaymentResultScreen';
import PurchaseHistoryScreen from '../../features/payments/screens/PurchaseHistoryScreen';
import SubscriptionScreen from '../../features/payments/screens/SubscriptionScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();
const ProfileStack = createNativeStackNavigator();
const ChatStack = createNativeStackNavigator();

function ProfileNavigator() {
  const { colors } = useTheme();
  return (
    <ProfileStack.Navigator
      id="ProfileNavigator"
      screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}
    >
      <ProfileStack.Screen name="ProfileMain" component={ProfileScreen} />
      <ProfileStack.Screen name="EditProfile" component={EditProfileScreen} />
    </ProfileStack.Navigator>
  );
}

function ChatNavigator() {
  const { colors } = useTheme();
  return (
    <ChatStack.Navigator
      id="ChatNavigator"
      screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}
    >
      <ChatStack.Screen name="ChatList" component={ChatScreen} />
    </ChatStack.Navigator>
  );
}

function DashboardTabs() {
  return (
    <Tab.Navigator
      id="DashboardTabs"
      tabBar={(props) => <FloatingTabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tab.Screen name="Swipe" component={HomeScreen} />
      <Tab.Screen name="Likes" component={LikesScreen} />
      <Tab.Screen name="Chats" component={ChatNavigator} />
      <Tab.Screen name="Profile" component={ProfileNavigator} />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  const { isLoggedIn, isRegistering, userStatus, initialize, resetUser } = useUserStore();
  const { initialize: initializeTheme } = useThemeStore();
  const { initialize: initializeNotifications } = useNotificationStore();
  const { colors } = useTheme();
  const [isInitializing, setIsInitializing] = React.useState(true);

  React.useEffect(() => {
    Promise.all([
      initialize(),
      initializeTheme(),
      initializeNotifications(),
    ]).finally(() => setIsInitializing(false));
  }, []);
  
  // Listen for forced logouts triggered by the axios interceptor (refresh token failure)
  React.useEffect(() => {
    const unsubscribe = authEvents.on('logout', () => {
      resetUser();
    });
    return unsubscribe;
  }, [resetUser]);

  if (isInitializing) {
    return null; // Or a splash screen component
  }

  return (
    <Stack.Navigator
      id="RootNavigator"
      screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}
    >
      {!isLoggedIn && !isRegistering ? (
        <Stack.Screen name="Auth" component={LoginScreen} />
      ) : userStatus !== 'active' ? (
        <Stack.Screen name="Onboarding" component={OnboardingScreen} />
      ) : (
        <Stack.Group>
          <Stack.Screen name="Main" component={DashboardTabs} />
          <Stack.Screen name="ChatDetail" component={ChatDetailScreen} />
          <Stack.Screen name="GroupManagement" component={GroupManagementScreen} />
          <Stack.Screen name="InviteAccept" component={InviteAcceptScreen} />
          <Stack.Screen name="FaceVerification" component={FaceVerificationScreen} />
          <Stack.Screen name="Events" component={EventsScreen} options={{ animation: 'slide_from_bottom' }} />
          <Stack.Screen
            name="EventMode"
            component={EventModeScreen}
            options={{ animation: 'fade' }}
            // One screen per event, so opening another event (e.g. from a
            // notification) does not reuse the open one's screens.
            getId={({ params }) => (params as { eventId?: string } | undefined)?.eventId}
          />
          <Stack.Screen name="EventInviteLink" component={EventInviteLinkScreen} />
          <Stack.Screen name="EventsSection" component={EventsSectionScreen} />
          <Stack.Screen name="EventCode" component={EventCodeScreen} />
          <Stack.Screen name="Checkout" component={CheckoutScreen} />
          <Stack.Screen name="Pay" component={PayScreen} />
          <Stack.Screen name="PaymentResult" component={PaymentResultScreen} />
          <Stack.Screen name="Settings" component={SettingsScreen} />
          <Stack.Screen name="NotificationSettings" component={NotificationSettingsScreen} />
          <Stack.Screen name="PurchaseHistory" component={PurchaseHistoryScreen} />
          <Stack.Screen name="Subscription" component={SubscriptionScreen} />
        </Stack.Group>
      )}
    </Stack.Navigator>
  );
}
