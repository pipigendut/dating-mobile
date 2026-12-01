/** Styles for InviteAcceptScreen. */
import { StyleSheet } from 'react-native';
import { font, radius } from '../../../shared/theme/theme';

export const styles = StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    ...font('semibold', 15),
    marginTop: 16,
  },
  header: {
    paddingTop: 14,
    paddingBottom: 12,
    paddingHorizontal: 12,
  },
  roundButton: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
    alignItems: 'center',
    gap: 24,
    paddingTop: 70,
    paddingHorizontal: 20,
  },
  iconHalo: {
    width: 148,
    height: 148,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCircle: {
    width: 120,
    height: 120,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    ...font('extrabold', 28, 34),
    letterSpacing: -0.5,
    textAlign: 'center',
  },
  subtitle: {
    ...font('regular', 15, 22),
    textAlign: 'center',
  },
  infoCard: {
    alignSelf: 'stretch',
    paddingVertical: 20,
    paddingHorizontal: 18,
    borderRadius: radius.section,
    borderWidth: 1,
    alignItems: 'center',
    gap: 8,
  },
  infoText: {
    ...font('regular', 14),
    textAlign: 'center',
  },
  groupName: {
    ...font('extrabold', 22, 28),
    letterSpacing: -0.3,
    textAlign: 'center',
  },
  disclaimer: {
    ...font('regular', 13, 20),
    textAlign: 'center',
    paddingHorizontal: 6,
  },
  actions: {
    paddingHorizontal: 20,
    paddingBottom: 22,
    gap: 6,
  },
  ownerMessage: {
    ...font('semibold', 13),
    textAlign: 'center',
    marginBottom: 6,
  },
  primaryButton: {
    height: 54,
    borderRadius: radius.pill,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 20,
  },
  redShadow: {
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 20,
    elevation: 6,
  },
  primaryButtonText: {
    ...font('extrabold', 15),
  },
  secondaryButton: {
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButtonText: {
    ...font('bold', 15),
  },
});
