import React, { useEffect } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronLeft } from 'lucide-react-native';

import { useTheme } from '../../../shared/hooks/useTheme';
import { font } from '../../../shared/theme/theme';
import { useAcceptEventInvite, useCancelRequest, useDeclineEventInvite, useEvent, useRequestToJoin } from '../../../services/api/event';
import { apiMessage } from '../../../lib/apiError';
import { useEventModeStore } from '../../../store/useEventModeStore';
import EventCard from '../components/EventCard';
import EventStatusBar from '../components/EventStatusBar';
import JoinRequestButton from '../components/JoinRequestButton';
import { EventTabBar } from '../components/EventTabBar';
import StatusPill from '../components/StatusPill';
import { EventProvider, useEventContext } from '../EventThemeContext';
import { STATUS_LABEL } from '../format';
import { useBackToEvents } from '../useBackToEvents';
import { eventTheme } from '../theme';
import EventChatScreen from './EventChatScreen';
import EventInfoScreen from './EventInfoScreen';
import EventManageScreen from './EventManageScreen';
import { EventChatsTab, EventMatchesTab } from './EventMatchesScreen';
import EventParticipantsScreen from './EventParticipantsScreen';
import EventProfileScreen from './EventProfileScreen';
import ManageInviteScreen from './ManageInviteScreen';
import ManageMatchesScreen from './ManageMatchesScreen';
import ManageParticipantsScreen from './ManageParticipantsScreen';
import ManageRequestsScreen from './ManageRequestsScreen';
import { showAlert } from '../../../shared/alert/showAlert';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function EventHeader() {
  const { event, theme } = useEventContext();
  const insets = useSafeAreaInsets();
  const back = useBackToEvents();
  return (
    <View style={[styles.header, { backgroundColor: theme.primary, paddingTop: insets.top + 18 }]}>
      <EventStatusBar light={theme.onPrimary === '#FFFFFF'} />
      <TouchableOpacity
        onPress={back}
        style={[styles.headerBack, { borderColor: theme.onPrimaryBorder }]}
        hitSlop={6}
        accessibilityRole="button"
        accessibilityLabel="Back to events"
      >
        <ChevronLeft size={22} color={theme.onPrimary} strokeWidth={2.6} />
      </TouchableOpacity>
      <Text style={[styles.headerTitle, { color: theme.onPrimary }]} numberOfLines={1} accessibilityRole="header">
        {event.title}
      </Text>
      <StatusPill
        label={STATUS_LABEL[event.status]}
        color={theme.onPrimary}
        live={event.status === 'ongoing'}
        style={[styles.headerStatus, { borderColor: theme.onPrimaryBorder }]}
      />
    </View>
  );
}

function EventTabs() {
  const { event, theme } = useEventContext();
  const organizer = event.my_role === 'organizer';
  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <Tab.Navigator
        id="EventTabs"
        tabBar={(props) => <EventTabBar {...props} />}
        screenOptions={{
          header: () => <EventHeader />,
          sceneStyle: { backgroundColor: theme.background },
        }}
      >
        <Tab.Screen name="EventParticipants" component={EventParticipantsScreen} options={{ title: 'Participants' }} />
        {!organizer && <Tab.Screen name="EventMatches" component={EventMatchesTab} options={{ title: 'Matches' }} />}
        {!organizer && <Tab.Screen name="EventChats" component={EventChatsTab} options={{ title: 'Chats' }} />}
        {/* With a cover, Info opens on it instead of the bar. */}
        <Tab.Screen name="EventInfo" component={EventInfoScreen} options={{ title: 'Info', headerShown: !event.cover_url }} />
        {organizer && <Tab.Screen name="EventManage" component={EventManageScreen} options={{ title: 'Manage' }} />}
      </Tab.Navigator>
    </View>
  );
}

/** Someone invited but not in yet: the event, and Join or Decline. */
function InvitedView({ inviteId }: { inviteId: string }) {
  const { event, theme } = useEventContext();
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const accept = useAcceptEventInvite();
  const decline = useDeclineEventInvite();
  return (
    <View style={[styles.invited, { backgroundColor: theme.background, paddingBottom: Math.max(insets.bottom, 16) + 12 }]}>
      <View style={styles.invitedMain}>
        <EventCard event={event} large />
        <Text style={[styles.invitedText, { color: theme.text }]}>You are invited to this event.</Text>
      </View>
      <View style={styles.invitedActions}>
        <TouchableOpacity
          style={[styles.join, { backgroundColor: theme.primary, shadowColor: theme.primary }]}
          disabled={accept.isPending}
          onPress={() =>
            accept.mutate(inviteId, { onError: (err) => showAlert('Could not join', apiMessage(err, 'Please try again.')) })
          }
          accessibilityRole="button"
          accessibilityState={{ busy: accept.isPending }}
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
          accessibilityRole="button"
        >
          <Text style={[styles.declineText, { color: theme.textSecondary }]}>Decline</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

/** A public event someone is not in: the event, and a request to join. */
function VisitorView() {
  const { event, theme } = useEventContext();
  const insets = useSafeAreaInsets();
  const request = useRequestToJoin();
  const cancel = useCancelRequest();
  const fail = (title: string) => (err: unknown) => showAlert(title, apiMessage(err, 'Please try again.'));
  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={[styles.visitor, { paddingBottom: Math.max(insets.bottom, 16) + 12 }]}
    >
      <EventCard event={event} large />
      <View style={[styles.visitorCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        {/* How many have joined is for members: a visitor sees the size only. */}
        <Text style={[styles.visitorCount, { color: theme.textSecondary }]}>
          Quota {event.quota} {event.quota === 1 ? 'person' : 'people'}
        </Text>
        {!!event.description && <Text style={[styles.visitorText, { color: theme.text }]}>{event.description}</Text>}
      </View>
      <JoinRequestButton
        theme={theme}
        request={event.my_request}
        busy={request.isPending || cancel.isPending}
        onRequest={() => request.mutate(event.id, { onError: fail('Could not send your request') })}
        onCancel={() => cancel.mutate(event.id, { onError: fail('Could not cancel') })}
        explain
      />
    </ScrollView>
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
  const { colors } = useTheme();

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
      showAlert('Event unavailable', 'This event is no longer available to you.');
      navigation.navigate('Events');
    }
  }, [error, navigation]);

  if (isLoading || !event) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        {isError ? (
          <TouchableOpacity onPress={() => refetch()} style={styles.retry} accessibilityRole="button">
            <Text style={[styles.retryText, { color: colors.text }]}>Could not load the event. Try again</Text>
          </TouchableOpacity>
        ) : (
          <ActivityIndicator color={colors.primary} />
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
      ) : event.my_role === 'visitor' ? (
        <View style={{ flex: 1, backgroundColor: theme.background }}>
          <EventHeader />
          <VisitorView />
        </View>
      ) : (
        // Profiles and chats open over the tabs, still inside the event.
        <Stack.Navigator id="EventStack" screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.background } }}>
          <Stack.Screen name="EventHome" component={EventTabs} />
          <Stack.Screen name="EventProfile" component={EventProfileScreen} />
          <Stack.Screen name="EventChat" component={EventChatScreen} />
          {/* Organizers: the pages Manage's menu opens. */}
          <Stack.Screen name="ManageRequests" component={ManageRequestsScreen} />
          <Stack.Screen name="ManageInvite" component={ManageInviteScreen} />
          <Stack.Screen name="ManageParticipants" component={ManageParticipantsScreen} />
          <Stack.Screen name="ManageMatches" component={ManageMatchesScreen} />
        </Stack.Navigator>
      )}
    </EventProvider>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  retry: { minHeight: 44, justifyContent: 'center' },
  retryText: { ...font('bold', 15), textAlign: 'center' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  headerBack: { width: 40, height: 40, borderRadius: 999, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  headerTitle: { ...font('extrabold', 22, 28), letterSpacing: -0.3, flexShrink: 1, flexGrow: 1 },
  headerStatus: { borderWidth: 1.5, alignSelf: 'center', flexShrink: 0 },
  invited: { flex: 1, paddingHorizontal: 16 },
  invitedMain: { flex: 1, justifyContent: 'center', gap: 18 },
  invitedText: { ...font('semibold', 16, 22), textAlign: 'center' },
  visitor: { paddingHorizontal: 10, paddingTop: 12, gap: 10 },
  visitorCard: { borderRadius: 22, borderWidth: 1, padding: 16, gap: 8 },
  visitorCount: { ...font('bold', 14) },
  visitorText: { ...font('medium', 15, 22) },
  invitedActions: { gap: 6 },
  join: {
    height: 54,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOpacity: 0.3,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  joinText: { ...font('extrabold', 16) },
  declineButton: { height: 48, alignItems: 'center', justifyContent: 'center' },
  declineText: { ...font('bold', 15) },
});
