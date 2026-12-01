/** Styles for LoginScreen and its landing and step views. */
import { StyleSheet } from 'react-native';
import { font, lightColors, radius } from '../../../shared/theme/theme';

export const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  landingBody: {
    paddingTop: 26,
    paddingHorizontal: 20,
    gap: 22,
  },
  greeting: {
    gap: 4,
  },
  landingActions: {
    gap: 14,
  },
  googleButton: {
    height: 54,
    borderRadius: radius.pill,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  busy: {
    opacity: 0.6,
  },
  // The Google pill is white in both themes, so its content uses the dark ink.
  googleButtonText: {
    ...font('extrabold', 15),
    color: lightColors.text,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  dividerLine: {
    flex: 1,
    height: 1,
  },
  dividerText: {
    ...font('semibold', 13),
  },
  providerButtons: {
    gap: 14,
  },
  landingButton: {
    height: 54,
  },
  buttonIcon: {
    marginRight: 8,
  },
  terms: {
    ...font('regular', 12, 18),
    textAlign: 'center',
  },
  link: {
    ...font('bold', 12, 18),
  },
  stepHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 14,
    paddingBottom: 12,
    paddingHorizontal: 12,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepHeaderTitle: {
    ...font('extrabold', 17),
    flex: 1,
    textAlign: 'center',
    // Balances the back button so the title sits in the middle of the screen.
    marginRight: 44,
  },
  stepScroll: {
    flexGrow: 1,
    paddingTop: 18,
    paddingHorizontal: 20,
    paddingBottom: 24,
    gap: 22,
  },
  iconTile: {
    width: 60,
    height: 60,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  titleBlock: {
    gap: 6,
  },
  bigTitle: {
    ...font('extrabold', 28, 34),
    letterSpacing: -0.5,
  },
  secondaryText: {
    ...font('regular', 15, 22),
  },
  inputGroup: {
    gap: 8,
  },
  label: {
    ...font('bold', 13),
    paddingLeft: 4,
  },
  field: {
    height: 54,
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: 18,
  },
  passwordField: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingRight: 6,
  },
  input: {
    ...font('medium', 15),
  },
  passwordInput: {
    flex: 1,
  },
  eyeButton: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    justifyContent: 'center',
    alignItems: 'center',
  },
  forgotButton: {
    alignSelf: 'flex-end',
    minHeight: 44,
    paddingHorizontal: 4,
    justifyContent: 'center',
  },
  forgotPassword: {
    ...font('bold', 14),
  },
  codeInput: {
    ...font('bold', 22),
    letterSpacing: 8,
    textAlign: 'center',
  },
  inputHint: {
    ...font('regular', 13),
    paddingLeft: 4,
  },
  card: {
    padding: 18,
    borderRadius: radius.section,
    borderWidth: 1,
    gap: 6,
  },
  cardTitle: {
    ...font('bold', 16),
    marginBottom: 2,
  },
  cardItem: {
    ...font('regular', 14, 20),
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 16,
  },
});
