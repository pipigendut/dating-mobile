/** Styles of the deck's loading and empty states. */
import { StyleSheet } from 'react-native';
import { font } from '../../../shared/theme/theme';
import { CARD_HEADER_SPACE } from './SwipeDeck';

export const styles = StyleSheet.create({
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    // Clear of the header drawn over the top.
    paddingTop: CARD_HEADER_SPACE,
  },
  emptyTitle: {
    ...font('extrabold', 24, 30),
    marginBottom: 10,
    textAlign: 'center',
  },
  emptySubtitle: {
    ...font('regular', 16, 22),
    textAlign: 'center',
  },
  emptyRewind: {
    marginTop: 20,
    minHeight: 48,
    paddingHorizontal: 22,
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  emptyRewindText: {
    ...font('extrabold', 15),
  },
  refreshAfterRewind: {
    marginTop: 10,
  },
  refreshButton: {
    marginTop: 20,
    minHeight: 48,
    paddingHorizontal: 24,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  refreshButtonText: {
    ...font('extrabold', 15),
    color: '#FFFFFF',
  },
});
