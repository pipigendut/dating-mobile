import React, { useEffect, useState } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';

import { keyboardInset } from './keyboardInset';

interface KeyboardSheetProps {
  /** The overlay's style; a bottom sheet sits at its end (justifyContent: 'flex-end'). */
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

/**
 * The web version of KeyboardSheet. A phone's browser lays the keyboard over
 * the page without resizing it, so a sheet at the bottom of the screen ends
 * up under the keyboard. The visual viewport is the part of the page still
 * visible: the overlay is padded by what the keyboard covers.
 */
export function KeyboardSheet({ style, children }: KeyboardSheetProps) {
  const [inset, setInset] = useState(0);

  useEffect(() => {
    const vv = typeof window === 'undefined' ? undefined : window.visualViewport;
    if (!vv) return;
    const update = () => setInset(keyboardInset(window.innerHeight, vv.height, vv.offsetTop));
    update();
    vv.addEventListener('resize', update);
    vv.addEventListener('scroll', update);
    return () => {
      vv.removeEventListener('resize', update);
      vv.removeEventListener('scroll', update);
    };
  }, []);

  return <View style={[style, inset > 0 && { paddingBottom: inset }]}>{children}</View>;
}
