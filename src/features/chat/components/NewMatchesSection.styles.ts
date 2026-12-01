/** Styles for NewMatchesSection. */
import { StyleSheet } from 'react-native';
import { font, glass } from '../../../shared/theme/theme';

export const styles = StyleSheet.create({
  sectionLabel: {
    ...font('bold', 12),
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  matchesLabel: {
    marginHorizontal: 16,
    marginTop: 4,
    marginBottom: 10,
  },
  messagesLabel: {
    marginHorizontal: 12,
    marginTop: 20,
    marginBottom: 6,
  },
  matchList: {
    paddingHorizontal: 16,
    gap: 10,
  },
  matchCard: {
    width: 84,
    height: 116,
    borderRadius: 20,
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  matchShade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '55%',
  },
  matchName: {
    ...font('extrabold', 13),
    color: glass.content,
    marginHorizontal: 8,
    marginBottom: 8,
  },
  likesCard: {
    borderWidth: 1,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  likesPhoto: {
    opacity: 0.35,
  },
  likesCount: {
    ...font('extrabold', 24),
  },
  likesLabel: {
    ...font('bold', 12),
  },
});
