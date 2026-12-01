/** Styles for SentLikeCard: a row for someone you liked. */
import { StyleSheet } from 'react-native';
import { font, radius } from '../../../../shared/theme/theme';

export const styles = StyleSheet.create({
  sentItemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.section,
    padding: 12,
    borderWidth: 1,
  },
  sentPhoto: {
    width: 60,
    height: 60,
    borderRadius: 30,
  },
  sentInfo: {
    flex: 1,
    marginLeft: 14,
  },
  sentNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sentName: {
    ...font('extrabold', 17, 22),
    flexShrink: 1,
  },
  crushChipSmall: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 7,
    height: 20,
    borderRadius: radius.pill,
    gap: 3,
  },
  crushChipSmallText: {
    ...font('bold', 10),
    color: '#FFFFFF',
  },
  sentTime: {
    ...font('medium', 13),
  },
  countdownContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  unlikeButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
