import { useNavigation } from '@react-navigation/native';

/**
 * Back to the list of events, from anywhere inside an event. It returns to
 * the list when the event was opened from it, and opens the list when the
 * event was opened from a notification or a link.
 */
export function useBackToEvents() {
  const navigation = useNavigation<any>();
  return () => navigation.navigate('Events');
}
