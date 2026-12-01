/** Styles for the photo header at the top of ExpandedProfileModal. */
import { Dimensions, StyleSheet } from 'react-native';
import { font, glass, radius } from '../../../../shared/theme/theme';

const { height: screenHeight } = Dimensions.get('window');
const HERO_HEIGHT = Math.min(600, screenHeight * 0.72);

export const styles = StyleSheet.create({
  hero: {
    height: HERO_HEIGHT,
    borderBottomLeftRadius: radius.card,
    borderBottomRightRadius: radius.card,
    overflow: 'hidden',
  },
  heroImage: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  shadeTop: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    height: 140,
  },
  shadeBottom: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '45%',
  },
  bars: {
    position: 'absolute',
    left: 20,
    right: 70,
    flexDirection: 'row',
    gap: 4,
  },
  bar: {
    flex: 1,
    height: 3,
    borderRadius: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.4)',
  },
  barActive: {
    backgroundColor: glass.content,
  },
  close: {
    position: 'absolute',
    right: 14,
  },
  heroInfo: {
    position: 'absolute',
    left: 20,
    right: 20,
    bottom: 22,
    gap: 10,
  },
  heroNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  heroName: {
    ...font('extrabold', 34),
    flexShrink: 1,
    color: glass.content,
    letterSpacing: -0.6,
  },
  heroAge: {
    ...font('regular', 30),
    letterSpacing: 0,
  },
  heroChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  grid: {
    flex: 1,
    gap: 2,
  },
  gridRow: {
    flex: 1,
    flexDirection: 'row',
    gap: 2,
  },
  gridImage: {
    flex: 1,
    height: '100%',
    resizeMode: 'cover',
  },
  browse: {
    ...StyleSheet.absoluteFillObject,
    flexDirection: 'row',
  },
  half: {
    flex: 1,
  },
});
