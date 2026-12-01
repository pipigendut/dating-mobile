/** Styles for the Swipee Premium card on the profile tab. */
import { StyleSheet } from 'react-native';
import { font, radius } from '../../../../shared/theme/theme';

export const styles = StyleSheet.create({
  statusTap: { marginTop: 6, alignSelf: 'flex-start' },
  premiumCard: {
    overflow: 'hidden',
    paddingVertical: 14,
    paddingLeft: 16,
    paddingRight: 14,
  },
  premiumHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  premiumTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  premiumTitle: {
    ...font('extrabold', 15, 20),
  },
  planBadge: {
    paddingHorizontal: 7,
    height: 18,
    borderRadius: radius.pill,
    justifyContent: 'center',
  },
  planBadgeText: {
    ...font('extrabold', 10),
    letterSpacing: 0.5,
  },
  plansButton: {
    height: 38,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  plansButtonText: {
    ...font('extrabold', 13),
  },
  seeAllBtn: {
    minHeight: 44,
    borderRadius: radius.pill,
    borderWidth: 1,
    marginTop: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  seeAllText: {
    ...font('extrabold', 13),
  },
});
