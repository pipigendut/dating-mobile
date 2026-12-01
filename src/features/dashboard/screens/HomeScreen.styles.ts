/** Styles of the Discover screen. */
import { StyleSheet } from 'react-native';
import { radius } from '../../../shared/theme/theme';
import { CARD_MARGIN, CARD_TOP } from '../deck/SwipeDeck';

export const styles = StyleSheet.create({
  gateCard: {
    flex: 1,
    marginTop: CARD_TOP,
    marginHorizontal: CARD_MARGIN,
    borderRadius: radius.card,
    borderWidth: 1,
    overflow: 'hidden',
  },
  gateHeader: {
    paddingTop: 12,
    paddingHorizontal: 12,
  },
  screen: {
    flex: 1,
  },
});
