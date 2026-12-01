/** Styles for EventProfileScreen. */
import { StyleSheet } from 'react-native';
import { font } from '../../../shared/theme/theme';

export const styles = StyleSheet.create({
  fill: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center', padding: 24, gap: 14 },
  errorText: { ...font('semibold', 15, 22), textAlign: 'center' },
  errorBack: { minHeight: 44, paddingHorizontal: 20, borderRadius: 999, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  errorBackText: { ...font('extrabold', 15) },
  body: { paddingHorizontal: 10, paddingTop: 12, gap: 10 },
  card: { borderRadius: 22, borderWidth: 1, padding: 18, gap: 10 },
  // The cards' radius, so photos line up with them.
  photo: { borderRadius: 22 },
  chipsCard: { gap: 12 },
  commentsCard: { paddingRight: 14, paddingBottom: 14, gap: 16 },
  label: { ...font('bold', 12), letterSpacing: 1, textTransform: 'uppercase' },
  bio: { ...font('semibold', 18, 26) },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { height: 36, paddingHorizontal: 13, borderRadius: 999, borderWidth: 1, justifyContent: 'center' },
  chipText: { ...font('semibold', 14) },
  commentText: { ...font('medium', 14, 20) },
});
