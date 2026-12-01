/** Styles for EventsSectionScreen. */
import { StyleSheet } from 'react-native';
import { font } from '../../../shared/theme/theme';

export const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 14, paddingBottom: 8, paddingHorizontal: 16 },
  back: { width: 42, height: 42, borderRadius: 999, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  title: { ...font('extrabold', 26, 32), letterSpacing: -0.5, flex: 1 },
  content: { paddingHorizontal: 10, gap: 10, flexGrow: 1 },
  tools: { gap: 10 },
  search: { height: 46, borderRadius: 999, borderWidth: 1, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 8 },
  searchInput: { ...font('semibold', 14), flex: 1, minWidth: 0, height: '100%', padding: 0 },
  chips: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  chip: { height: 36, paddingHorizontal: 13, borderRadius: 999, borderWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 6 },
  chipText: { ...font('bold', 13) },
  total: { ...font('bold', 13), marginHorizontal: 6 },
  more: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, height: 56 },
  moreText: { ...font('bold', 13) },
  past: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 52, paddingHorizontal: 16, borderRadius: 18, borderWidth: 1, marginTop: 6 },
  pastText: { ...font('bold', 15) },
  loading: { marginTop: 40 },
  empty: { alignItems: 'center', gap: 8, paddingHorizontal: 24, paddingTop: 40 },
  emptyTitle: { ...font('extrabold', 20, 26), textAlign: 'center' },
  emptyText: { ...font('medium', 15, 22), textAlign: 'center' },
  clear: { marginTop: 8, minHeight: 44, paddingHorizontal: 20, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  clearText: { ...font('extrabold', 15) },
});
