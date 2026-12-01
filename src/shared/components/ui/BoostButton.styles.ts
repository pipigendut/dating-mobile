/** Styles for BoostButton. */
import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  sparkCanvas: {
    position: 'absolute',
    width: 300,
    height: 400,
    zIndex: 1,
    overflow: 'visible',
  },
  touchable: {
    overflow: 'hidden',
  },
  btnInner: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  idle: {
    borderWidth: 1,
  },
});
