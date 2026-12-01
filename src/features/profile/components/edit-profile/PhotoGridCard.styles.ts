/** Styles for the Edit Profile photo grid card. */
import { StyleSheet } from 'react-native';
import { font, radius } from '../../../../shared/theme/theme';

export const PHOTO_GAP = 8;

export const styles = StyleSheet.create({
  titleBlock: {
    gap: 2,
  },
  sectionTitle: {
    ...font('extrabold', 18),
  },
  sectionSubtitle: {
    ...font('regular', 13),
  },
  photoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: PHOTO_GAP,
  },
  photoBox: {
    height: 146,
    borderRadius: 18,
    overflow: 'hidden',
  },
  addPhotoBox: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
  addPhotoText: {
    ...font('bold', 12),
  },
  image: {
    width: '100%',
    height: '100%',
  },
  mainOutline: {
    ...StyleSheet.absoluteFillObject,
    borderWidth: 2,
    borderRadius: 18,
  },
  mainBadge: {
    position: 'absolute',
    left: 7,
    bottom: 7,
    height: 24,
    paddingHorizontal: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: radius.pill,
  },
  mainBadgeText: {
    ...font('extrabold', 11),
  },
  removeBtn: {
    position: 'absolute',
    top: 7,
    right: 7,
  },
});
