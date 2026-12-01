/** Styles for IncomingLikeTile: the photo tile, its lock overlay and its badges. */
import { StyleSheet } from 'react-native';
import { font, glass, radius } from '../../../../shared/theme/theme';

const TILE_HEIGHT = 250;

export const styles = StyleSheet.create({
  blurredGrid: { flexDirection: 'column' },
  blurredRow: { flex: 1, flexDirection: 'row' },
  blurredCell: { flex: 1 },
  tile: {
    height: TILE_HEIGHT,
    borderRadius: radius.section,
    overflow: 'hidden',
  },
  tileShade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '50%',
  },
  tileInfo: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 12,
  },
  tileName: {
    ...font('extrabold', 17, 22),
    color: glass.content,
  },
  tilePlace: {
    ...font('medium', 12, 16),
    color: glass.contentSecondary,
  },
  lockOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15, 16, 19, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  lockText: {
    ...font('bold', 13),
    color: glass.content,
  },
  crushChip: {
    position: 'absolute',
    top: 10,
    left: 10,
    height: 26,
    paddingHorizontal: 11,
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  crushChipText: {
    ...font('bold', 12),
    color: '#FFFFFF',
  },
  boostBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 30,
    height: 30,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: glass.background,
    borderWidth: 1,
    borderColor: glass.border,
  },
});
