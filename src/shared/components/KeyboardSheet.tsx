import React from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';

interface KeyboardSheetProps {
  /** The overlay's style; a bottom sheet sits at its end (justifyContent: 'flex-end'). */
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

/**
 * The overlay of a bottom sheet with a text field: it makes room for the
 * keyboard so the sheet stays above it. keyboard-controller's view works in
 * a Modal and with Android's edge-to-edge, where React Native's own does not.
 * The web has its own version (KeyboardSheet.web).
 */
export function KeyboardSheet({ style, children }: KeyboardSheetProps) {
  return (
    <KeyboardAvoidingView behavior="padding" style={style}>
      {children}
    </KeyboardAvoidingView>
  );
}
