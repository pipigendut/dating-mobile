/** Styles for ConversationRow. */
import { StyleSheet } from 'react-native';
import { font, radius } from '../../../shared/theme/theme';

export const styles = StyleSheet.create({
  chatItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 18,
  },
  avatarContainer: {
    width: 56,
    height: 56,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  onlineBadge: {
    position: 'absolute',
    right: 1,
    bottom: 1,
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 3,
  },
  chatInfo: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  name: {
    ...font('bold', 16),
    flexShrink: 1,
  },
  nameUnread: {
    ...font('extrabold', 16),
  },
  groupTag: {
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: 7,
    paddingVertical: 1,
  },
  groupTagText: {
    ...font('bold', 11),
  },
  time: {
    ...font('medium', 12),
    marginLeft: 'auto',
  },
  timeUnread: {
    ...font('bold', 12),
  },
  messageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  lastMessage: {
    ...font('medium', 14),
    flex: 1,
  },
  lastMessageUnread: {
    ...font('bold', 14),
  },
  senderNamePrefix: {
    ...font('semibold', 14),
  },
  yourTurnBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  yourTurnText: {
    ...font('extrabold', 11),
  },
  unreadBadge: {
    minWidth: 20,
    height: 20,
    paddingHorizontal: 6,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadCount: {
    ...font('extrabold', 11),
  },
});
