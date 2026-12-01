/** Styles for ProfileScreen, plus the card and row pieces its sections share. */
import { StyleSheet } from 'react-native';
import { font, radius } from '../../../shared/theme/theme';

export const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 10,
    paddingTop: 8,
    gap: 10,
  },
  card: {
    borderRadius: radius.section,
    borderWidth: 1,
  },
  iconTile: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowBody: {
    flex: 1,
    gap: 1,
  },
  rowTitle: {
    ...font('bold', 15, 20),
  },
  rowSubtitle: {
    ...font('regular', 13, 18),
  },
  stats: {
    flexDirection: 'row',
    gap: 10,
  },
  statTile: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 12,
  },
  statValue: {
    ...font('extrabold', 18, 22),
  },
  statLabel: {
    ...font('medium', 12, 16),
  },
});
