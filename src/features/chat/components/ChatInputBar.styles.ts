/** Styles for ChatInputBar. */
import { StyleSheet } from 'react-native';
import { font, radius } from '../../../shared/theme/theme';

export const styles = StyleSheet.create({
  roundButton: {
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 10,
  },
  inputButton: {
    width: 46,
    height: 46,
  },
  inputPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 46,
    paddingLeft: 16,
    paddingRight: 8,
    borderRadius: 23,
    borderWidth: 1,
  },
  input: {
    ...font('medium', 15, 20),
    flex: 1,
    minWidth: 0,
    paddingTop: 12,
    paddingBottom: 12,
    maxHeight: 120,
  },
  gifButton: {
    height: 30,
    paddingHorizontal: 8,
    borderWidth: 1.5,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gifButtonText: {
    ...font('extrabold', 11),
  },
  sendButton: {
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 4,
  },
  photosLocked: {
    opacity: 0.45,
  },
  sendButtonDisabled: {
    opacity: 0.45,
    shadowOpacity: 0,
    elevation: 0,
  },
});
