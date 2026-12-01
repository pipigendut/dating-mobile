/** Styles for EditProfileScreen, plus the input colors its text fields share. */
import { StyleSheet } from 'react-native';
import { Colors, font, radius } from '../../../shared/theme/theme';

export const inputColors = (colors: Colors) => ({
  backgroundColor: colors.surface2,
  borderColor: colors.border,
  color: colors.text,
});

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
  headerTitle: {
    ...font('extrabold', 17),
    flex: 1,
    textAlign: 'center',
  },
  saveButton: {
    width: 56,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveText: {
    ...font('extrabold', 16),
  },
  scrollContent: {
    paddingTop: 16,
    paddingHorizontal: 10,
    paddingBottom: 40,
    gap: 10,
  },
  card: {
    borderWidth: 1,
    borderRadius: radius.section,
    padding: 16,
    gap: 12,
  },
  label: {
    ...font('bold', 12),
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  labelNote: {
    ...font('semibold', 12),
    letterSpacing: 0,
    textTransform: 'none',
  },
  genderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  genderText: {
    ...font('bold', 16),
  },
  input: {
    ...font('semibold', 15),
    height: 48,
    borderWidth: 1,
    borderRadius: radius.control,
    paddingHorizontal: 14,
  },
  textArea: {
    height: 108,
    paddingTop: 12,
    paddingBottom: 12,
    lineHeight: 22,
    textAlignVertical: 'top',
  },
  counter: {
    ...font('semibold', 12),
    alignSelf: 'flex-end',
    marginTop: -4,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  slider: {
    width: '100%',
    height: 28,
  },
  rangeLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  rangeText: {
    ...font('semibold', 12),
  },
});
