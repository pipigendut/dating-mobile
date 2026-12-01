/** Styles for MessageBubble. */
import { StyleSheet } from 'react-native';
import { font, radius } from '../../../shared/theme/theme';

export const styles = StyleSheet.create({
  messageWrapper: {
    marginVertical: 4,
    flexDirection: 'row',
    width: '100%',
  },
  myMessageWrapper: {
    justifyContent: 'flex-end',
  },
  theirMessageWrapper: {
    justifyContent: 'flex-start',
  },
  messageContentContainer: {
    maxWidth: '76%',
  },
  messageSenderAvatar: {
    width: 28,
    height: 28,
    borderRadius: radius.pill,
    marginRight: 8,
    alignSelf: 'flex-end',
    marginBottom: 2,
  },
  messageSenderName: {
    ...font('semibold', 11),
    marginLeft: 6,
    marginBottom: 3,
  },
  messageBubble: {
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  mediaBubble: {
    overflow: 'hidden',
  },
  myBubble: {
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderBottomLeftRadius: 22,
    borderBottomRightRadius: 6,
  },
  theirBubble: {
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderBottomLeftRadius: 6,
    borderBottomRightRadius: 22,
  },
  messageText: {
    ...font('medium', 15, 21),
  },
  mediaCaption: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    maxWidth: 220,
  },
  attachmentImage: {
    width: 220,
    maxHeight: 320,
  },
  attachmentMissing: {
    ...font('medium', 13),
    fontStyle: 'italic',
    opacity: 0.7,
  },
  gifContent: {
    width: 200,
    height: 200,
  },
  messageFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginTop: 4,
  },
  mediaFooter: {
    marginHorizontal: 4,
  },
  timestamp: {
    ...font('medium', 11),
  },
  myTimestamp: {
    opacity: 0.75,
  },
  statusIcon: {
    marginLeft: 4,
  },
});
