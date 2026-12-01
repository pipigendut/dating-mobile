/** Styles of the shared swipe deck's frame. */
import { StyleSheet } from 'react-native';
import { CARD_MARGIN, CARD_TOP } from '../deck/SwipeDeck';

const DECK_TOP = 4;

export const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  swiperContainer: {
    flex: 1,
    marginTop: DECK_TOP,
  },
  header: {
    position: 'absolute',
    top: DECK_TOP + CARD_TOP + 12,
    left: CARD_MARGIN + 12,
    right: CARD_MARGIN + 12,
  },
});
