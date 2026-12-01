/** Styles for the profile hero card (main photo, name and actions). */
import { StyleSheet } from 'react-native';
import { font, glass, radius } from '../../../../shared/theme/theme';

export const styles = StyleSheet.create({
  hero: {
    height: 330,
    borderRadius: radius.card,
    overflow: 'hidden',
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
    height: '60%',
  },
  heroTop: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 12,
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  heroBottom: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 16,
    gap: 12,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  heroName: {
    ...font('extrabold', 28, 34),
    letterSpacing: -0.5,
    color: glass.content,
    flexShrink: 1,
  },
  heroHint: {
    ...font('medium', 13, 18),
    color: glass.contentSecondary,
  },
  heroActions: {
    flexDirection: 'row',
    gap: 8,
  },
  heroButton: {
    flex: 1,
    height: 46,
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  editButton: {
    shadowColor: '#DC2626',
    shadowOpacity: 0.35,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  previewButton: {
    backgroundColor: glass.background,
    borderWidth: 1,
    borderColor: glass.border,
  },
  heroButtonText: {
    ...font('extrabold', 15),
    color: glass.content,
  },
});
