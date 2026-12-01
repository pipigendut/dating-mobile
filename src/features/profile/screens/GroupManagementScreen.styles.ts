/** Styles for GroupManagementScreen: header, content, shared card pieces and the info card. */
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
  },
  roundButton: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    ...font('extrabold', 17),
    flex: 1,
    textAlign: 'center',
  },
  headerSpacer: { width: 44 },
  content: {
    paddingTop: 8,
    paddingHorizontal: 10,
    paddingBottom: 40,
    gap: 10,
  },
  contentWithFooter: { paddingBottom: 120 },
  label: {
    ...font('bold', 12),
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  sectionLabel: {
    marginTop: 4,
    marginHorizontal: 8,
  },
  loader: { marginVertical: 20 },
  card: {
    borderWidth: 1,
    borderRadius: radius.section,
  },
  createCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
  },
  iconTile: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  groupName: {
    ...font('extrabold', 17),
  },
  infoCard: {
    paddingTop: 14,
    paddingHorizontal: 14,
    paddingBottom: 6,
  },
  infoLabel: {
    marginHorizontal: 4,
    marginBottom: 4,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
    paddingVertical: 10,
    paddingHorizontal: 4,
  },
  infoEmoji: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoEmojiText: { fontSize: 20 },
  flexText: {
    flex: 1,
    gap: 2,
  },
  infoTitle: {
    ...font('extrabold', 15),
  },
  mutedText: {
    ...font('regular', 13, 18),
  },
});
