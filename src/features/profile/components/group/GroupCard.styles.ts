/** Styles for the Group Management group card and its member list. */
import { StyleSheet } from 'react-native';
import { font, radius } from '../../../../shared/theme/theme';

export const styles = StyleSheet.create({
  groupCard: { padding: 6 },
  groupCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 10,
  },
  groupInfo: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  ownerBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: 22,
    paddingHorizontal: 8,
    borderRadius: radius.pill,
  },
  ownerBadgeText: {
    ...font('extrabold', 11),
  },
  divider: {
    height: 1,
    marginHorizontal: 10,
  },
  membersTitle: {
    ...font('extrabold', 14),
    marginTop: 12,
    marginHorizontal: 10,
    marginBottom: 2,
  },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 10,
  },
  memberAvatar: {
    width: 46,
    height: 46,
    borderRadius: radius.pill,
  },
  memberName: {
    ...font('bold', 15),
    flex: 1,
  },
  memberYou: {
    ...font('semibold', 15),
  },
  memberAction: {
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
