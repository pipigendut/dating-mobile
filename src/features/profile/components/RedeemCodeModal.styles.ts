/** Styles for RedeemCodeModal's code sheet; label and big button are shared with the success view. */
import { StyleSheet } from 'react-native';
import { font, radius } from '../../../shared/theme/theme';

export const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    paddingTop: 10,
    paddingHorizontal: 20,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    borderTopWidth: 1,
    gap: 18,
  },
  grabber: {
    width: 38,
    height: 5,
    borderRadius: radius.pill,
    alignSelf: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
  },
  headerIcon: {
    width: 48,
    height: 48,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    flex: 1,
    gap: 4,
    paddingTop: 2,
  },
  title: {
    ...font('extrabold', 22, 28),
    letterSpacing: -0.3,
  },
  help: {
    ...font('regular', 14, 20),
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  field: {
    gap: 8,
  },
  label: {
    ...font('bold', 12, 16),
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  input: {
    height: 66,
    paddingHorizontal: 18,
    borderRadius: 20,
    borderWidth: 1.5,
    textAlign: 'center',
  },
  inputFilled: {
    ...font('extrabold', 24),
    letterSpacing: 3,
  },
  inputEmpty: {
    ...font('semibold', 18),
    letterSpacing: 0.5,
  },
  error: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 2,
  },
  errorText: {
    ...font('semibold', 14, 20),
    flexShrink: 1,
  },
  bigButton: {
    height: 56,
  },
  bigButtonText: {
    ...font('extrabold', 17),
  },
  fine: {
    ...font('regular', 12, 17),
    textAlign: 'center',
  },
});
