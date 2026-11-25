import React, { useEffect } from 'react';
import { ActivityIndicator, Alert, StatusBar, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Heart, Info, MessageCircle, Settings2, Users } from 'lucide-react-native';

import { apiMessage, useAcceptEventInvite, useDeclineEventInvite, useEvent } from '../../../services/api/event';
import { useEventModeStore } from '../../../store/useEventModeStore';
import EventCard from '../components/EventCard';
import { EventProvider, useEventContext } from '../EventThemeContext';
import { STATUS_LABEL } from '../format';
import { eventTheme } from '../theme';
import EventChatScreen from './EventChatScreen';
import EventInfoScreen from './EventInfoScreen';
import EventManageScreen from './EventManageScreen';
import { eventMatchList } from './EventMatchesScreen';
import EventParticipantsScreen from './EventParticipantsScreen';
import EventProfileScreen from './EventProfileScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

const MatchesTab = eventMatchList(false);
const ChatsTab = eventMatchList(true);

function EventHeader() {
  const { event, theme } = useEventContext();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.header, { backgroundColor: theme.primary, paddingTop: insets.top + 8 }]}>
      <StatusBar barStyle={theme.onPrimary === '#FFFFFF' ? 'light-content' : 'dark-content'} backgroundColor={theme.primary} />
      <Text style={[styles.headerTitle, { color: theme.onPrimary }]} numberOfLines={1}>
        {event.title}
      </Text>
      <Text style={[styles.headerStatus, { color: theme.onPrimary, borderColor: theme.onPrimary }]}>
        {STATUS_LABEL[event.status]}
      </Text>
    </View>
  );
}

function EventTabs() {
  const { event, theme } = useEventContext();
  const organizer = event.my_role === 'organizer';
  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <EventHeader />
      <Tab.Navigator
        id="EventTabs"
        screenOptions={({ route }) => ({
          headerShown: false,
          tabBarActiveTintColor: theme.primary === theme.surface ? theme.text : theme.primary,
          tabBarInactiveTintColor: theme.textSecondary,
          tabBarStyle: { backgroundColor: theme.surface, borderTopColor: theme.border, height: 60, paddingBottom: 5 },
          sceneStyle: { backgroundColor: theme.background },
          tabBarIcon: ({ color, size, focused }) => {
            switch (route.name) {
              case 'EventParticipants':
                return <Users color={color} size={size} />;
              case 'EventMatches':
                return <Heart color={color} size={size} fill={focused ? color : 'none'} />;
              case 'EventChats':
                return <MessageCircle color={color} size={size} />;
              case 'EventManage':
                return <Settings2 color={color} size={size} />;
              default:
                return <Info color={color} size={size} />;
            }
          },
        })}
      >
        <Tab.Screen name="EventParticipants" component={EventParticipantsScreen} options={{ title: 'Participants' }} />
        {!organizer && <Tab.Screen name="EventMatches" component={MatchesTab} options={{ title: 'Matches' }} />}
        {!organizer && <Tab.Screen name="EventChats" component={ChatsTab} options={{ title: 'Chats' }} />}
        <Tab.Screen name="EventInfo" component={EventInfoScreen} options={{ title: 'Info' }} />
        {organizer && <Tab.Screen name="EventManage" component={EventManageScreen} options={{ title: 'Manage' }} />}
      </Tab.Navigator>
    </View>
  );
}

/** Someone invited but not in yet: the event, and Join or Decline. */
function InvitedView({ inviteId }: { inviteId: string }) {
  const { event, theme } = useEventContext();
  const navigation = useNavigation<any>();
  const accept = useAcceptEventInvite();
  const decline = useDeclineEventInvite();
  return (
    <View style={[styles.invited, { backgroundColor: theme.background }]}>
      <EventCard event={event} />
      <Text style={[styles.invitedText, { color: theme.text }]}>You are invited to this event.</Text>
      <TouchableOpacity
        style={[styles.join, { backgroundColor: theme.primary }]}
        disabled={accept.isPending}
        onPress={() =>
          accept.mutate(inviteId, { onError: (err) => Alert.alert('Could not join', apiMessage(err, 'Please try again.')) })
        }
      >
        {accept.isPending ? (
          <ActivityIndicator color={theme.onPrimary} />
        ) : (
          <Text style={[styles.joinText, { color: theme.onPrimary }]}>Join the event</Text>
        )}
      </TouchableOpacity>
      <TouchableOpacity
        onPress={() => decline.mutate(inviteId, { onSuccess: () => navigation.navigate('Events') })}
        style={styles.declineButton}
      >
        <Text style={{ color: theme.textSecondary, fontWeight: '600' }}>Decline</Text>
      </TouchableOpacity>
    </View>
  );
}

/**
 * Event mode: the event's own screens and tab bar, in its colors. The
 * floating button becomes the Swipee icon here, to go back to the app.
 */
export default function EventModeScreen() {
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  const eventId: string = route.params?.eventId;
  const { data: event, isLoading, isError, error, refetch } = useEvent(eventId);
  const { enter, exit } = useEventModeStore();

  useFocusEffect(
    React.useCallback(() => {
      enter(eventId);
      return () => exit();
    }, [eventId, enter, exit])
  );

  // Leaving an event that is gone (removed, cancelled draft): back to Events.
  useEffect(() => {
    const status = (error as any)?.response?.status;
    if (status === 404) {
      Alert.alert('Event unavailable', 'This event is no longer available to you.');
      navigation.navigate('Events');
    }
  }, [error, navigation]);

  if (isLoading || !event) {
    return (
      <View style={styles.center}>
        {isError ? (
          <TouchableOpacity onPress={() => refetch()}>
            <Text style={{ fontWeight: '700' }}>Could not load the event. Try again</Text>
          </TouchableOpacity>
        ) : (
          <ActivityIndicator />
        )}
      </View>
    );
  }

  const theme = eventTheme(event.primary_color, event.secondary_color);
  return (
    <EventProvider event={event}>
      {event.my_role === 'invited' && event.invite_id ? (
        <View style={{ flex: 1, backgroundColor: theme.background }}>
          <EventHeader />
          <InvitedView inviteId={event.invite_id} />
        </View>
      ) : (
        // Profiles and chats open over the tabs, still inside the event.
        <Stack.Navigator id="EventStack" screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.background } }}>
          <Stack.Screen name="EventHome" component={EventTabs} />
          <Stack.Screen name="EventProfile" component={EventProfileScreen} />
          <Stack.Screen name="EventChat" component={EventChatScreen} />
        </Stack.Navigator>
      )}
    </EventProvider>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingBottom: 12 },
  headerTitle: { flex: 1, fontSize: 20, fontWeight: '800' },
  headerStatus: { fontSize: 11, fontWeight: '700', borderWidth: 1, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2 },
  invited: { flex: 1, padding: 20 },
  invitedText: { fontSize: 16, textAlign: 'center', marginVertical: 12 },
  join: { height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  joinText: { fontSize: 16, fontWeight: '700' },
  declineButton: { alignItems: 'center', padding: 14 },
});
