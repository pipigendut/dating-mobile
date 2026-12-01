/** Styles for SettingsScreen: header, sections, list rows, footer and the shared sub-modal frame. */
import { StyleSheet } from 'react-native';
import { font, radius } from '../../../shared/theme/theme';

export const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingTop: 14,
    paddingBottom: 12,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
  },
  roundButton: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    ...font('extrabold', 17),
    flex: 1,
    textAlign: 'center',
  },
  scrollContent: {
    padding: 16,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    ...font('bold', 12),
    marginBottom: 10,
    marginLeft: 4,
    letterSpacing: 1,
  },
  card: {
    borderRadius: radius.section,
    borderWidth: 1,
    overflow: 'hidden',
  },
  item: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    minHeight: 56,
    borderBottomWidth: 1,
  },
  lastItem: {
    borderBottomWidth: 0,
  },
  itemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  itemLabel: {
    ...font('semibold', 15),
  },
  itemRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  itemValue: {
    ...font('medium', 14),
  },
  // A long address shrinks and ends in an ellipsis beside its label.
  email: {
    flexShrink: 1,
    marginLeft: 16,
    textAlign: 'right',
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: radius.pill,
    borderWidth: 1,
    gap: 10,
    marginTop: 8,
  },
  logoutText: {
    ...font('extrabold', 16),
  },
  logoutAllBtn: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
    marginBottom: 24,
  },
  logoutAllText: {
    ...font('semibold', 14),
  },
  footer: {
    alignItems: 'center',
    marginBottom: 40,
  },
  version: {
    ...font('medium', 12),
    marginBottom: 4,
  },
  copyright: {
    ...font('medium', 12),
  },
  subModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  subModalContent: {
    width: '100%',
    borderRadius: radius.section,
    borderWidth: 1,
    padding: 20,
  },
  subModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  subModalTitle: {
    ...font('extrabold', 18),
  },
});
