/** Styles for the redeem success view and its reward rows. */
import { StyleSheet } from 'react-native';
import { font, radius } from '../../../../shared/theme/theme';

export const styles = StyleSheet.create({
  success: {
    flex: 1,
  },
  successGlow: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    height: '60%',
  },
  successClose: {
    position: 'absolute',
    right: 16,
    zIndex: 1,
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  successContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  giftBadge: {
    width: 96,
    height: 96,
    borderRadius: radius.pill,
    borderWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.45,
    shadowRadius: 20,
    elevation: 8,
  },
  eyebrow: {
    ...font('extrabold', 13, 18),
    letterSpacing: 1.4,
    textTransform: 'uppercase',
    marginTop: 26,
  },
  promotion: {
    ...font('extrabold', 32, 38),
    letterSpacing: -0.8,
    textAlign: 'center',
    marginTop: 8,
  },
  description: {
    ...font('regular', 15, 21),
    textAlign: 'center',
    marginTop: 8,
  },
  rewards: {
    alignSelf: 'stretch',
    marginTop: 26,
    padding: 4,
    borderRadius: radius.section,
    borderWidth: 1,
  },
  rewardsLabel: {
    paddingTop: 12,
    paddingHorizontal: 12,
    paddingBottom: 4,
  },
  reward: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 12,
  },
  rewardIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rewardTitle: {
    ...font('extrabold', 16, 22),
    flex: 1,
  },
  rewardDetail: {
    ...font('semibold', 13, 18),
  },
  push: {
    flexGrow: 1,
    minHeight: 24,
  },
});
