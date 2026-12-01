/** Styles for ChatScreen. */
import { StyleSheet } from 'react-native';
import { font, radius } from '../../../shared/theme/theme';

export const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 12,
  },
  headerTitle: {
    ...font('extrabold', 28, 34),
    letterSpacing: -0.5,
  },
  listContent: {
    paddingHorizontal: 4,
  },
  separator: {
    height: 2,
  },
  emptyContainer: {
    flex: 1,
    paddingHorizontal: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyIconContainer: {
    width: 96,
    height: 96,
    borderRadius: radius.pill,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  emptyTitle: {
    ...font('extrabold', 22),
    marginBottom: 8,
  },
  emptySubtitle: {
    ...font('medium', 15, 22),
    textAlign: 'center',
    marginBottom: 24,
  },
  skeletonList: {
    paddingHorizontal: 12,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
  },
});
