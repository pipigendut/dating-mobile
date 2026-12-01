/** Styles for ChatHeader. */
import { StyleSheet } from 'react-native';
import { font, radius } from '../../../shared/theme/theme';

export const styles = StyleSheet.create({
  roundButton: {
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingTop: 14,
    paddingBottom: 12,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
  },
  headerButton: {
    width: 44,
    height: 44,
  },
  headerInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 44,
  },
  avatarContainer: {
    width: 44,
    height: 44,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  onlineBadge: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 13,
    height: 13,
    borderRadius: 7,
    borderWidth: 3,
  },
  headerText: {
    flex: 1,
    justifyContent: 'center',
    gap: 1,
  },
  headerNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerName: {
    ...font('extrabold', 17),
    flexShrink: 1,
  },
  verifiedIcon: {
    marginLeft: 6,
    flexShrink: 0,
  },
  activityText: {
    ...font('semibold', 12),
  },
  typingText: {
    ...font('semibold', 12),
    fontStyle: 'italic',
  },
});
