/** Styles of the plans sheet. */
import { StyleSheet } from 'react-native';
import { font, radius } from '../../../shared/theme/theme';

export const styles = StyleSheet.create({
  have: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 16 },
  haveText: { ...font('semibold', 13, 18), flex: 1 },
  loading: { paddingVertical: 60 },
  hero: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  heroIcon: { width: 48, height: 48, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  heroText: { flex: 1, gap: 2 },
  seg: { flexDirection: 'row', padding: 4, borderRadius: radius.pill, borderWidth: 1 },
  segButton: { flex: 1, height: 36, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  segText: { ...font('semibold', 14) },
  segTextOn: { ...font('extrabold', 14) },
  features: { gap: 10 },
  feature: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  featureIcon: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  featureText: { ...font('semibold', 14), flex: 1 },
});
