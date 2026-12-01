/** Styles for ExpandedProfileModal. */
import { Dimensions, StyleSheet } from 'react-native';
import { font } from '../../../shared/theme/theme';

const { width } = Dimensions.get('window');
const GUTTER = 10;
export const PHOTO_WIDTH = width - GUTTER * 2;

export const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 100, // above the deck
  },
  body: {
    paddingHorizontal: GUTTER,
    paddingTop: 12,
    gap: 10,
  },
  memberHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 8,
    marginTop: 4,
  },
  memberName: {
    ...font('extrabold', 26),
    letterSpacing: -0.4,
  },
  memberAge: {
    ...font('regular', 24),
    letterSpacing: 0,
  },
  bio: {
    ...font('semibold', 18, 26),
  },
});
