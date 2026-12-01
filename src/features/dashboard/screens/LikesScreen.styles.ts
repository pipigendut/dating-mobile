/** Styles for LikesScreen. */
import { StyleSheet } from 'react-native';
import { font } from '../../../shared/theme/theme';

export const GUTTER = 10;

export const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    paddingHorizontal: GUTTER,
    gap: GUTTER,
  },
  gridRow: {
    gap: GUTTER,
  },
  footerSpinner: {
    marginVertical: 10,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 100,
  },
  emptyTitle: {
    ...font('extrabold', 20, 26),
    marginBottom: 4,
  },
  emptySubtitle: {
    ...font('regular', 15, 21),
    textAlign: 'center',
    paddingHorizontal: 32,
  },
});
