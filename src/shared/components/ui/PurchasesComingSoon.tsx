import React from 'react';
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';

import { useTheme } from '../../hooks/useTheme';
import { font } from '../../theme/theme';
import { Button } from './Button';

/**
 * Where a buy button goes until payments are connected: it shows the prices
 * but cannot buy. Plans and packs are given from the admin dashboard
 * meanwhile.
 */
export function PurchasesComingSoon({ style, noteColor }: { style?: StyleProp<ViewStyle>; noteColor?: string }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.wrap, style]}>
      <Button title="Purchases coming soon" onPress={() => undefined} disabled />
      <Text style={[styles.note, { color: noteColor ?? colors.textSecondary }]}>
        Buying in the app opens soon.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8, alignSelf: 'stretch' },
  note: { ...font('medium', 13), textAlign: 'center' },
});
