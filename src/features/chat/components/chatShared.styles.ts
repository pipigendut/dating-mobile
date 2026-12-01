/** Styles shared by the chat's header and input bar. */
import { StyleSheet } from 'react-native';
import { radius } from '../../../shared/theme/theme';

export const chatShared = StyleSheet.create({
  roundButton: {
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
