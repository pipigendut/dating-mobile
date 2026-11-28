import React from 'react';
import { StatusBar } from 'react-native';
import { useIsFocused } from '@react-navigation/native';

/**
 * The status bar style for the screen it sits in. Tab and stack screens stay
 * mounted behind the one in front, so only the focused one may set it.
 */
export default function EventStatusBar({ light }: { light: boolean }) {
  const focused = useIsFocused();
  if (!focused) return null;
  return <StatusBar barStyle={light ? 'light-content' : 'dark-content'} />;
}
