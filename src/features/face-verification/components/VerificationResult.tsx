/** A verification outcome: a toned icon, a title, an optional explanation and one action. */
import React from 'react';
import { Text, View, TouchableOpacity } from 'react-native';
import { useTheme } from '../../../shared/hooks/useTheme';
import { styles } from '../screens/FaceVerificationScreen.styles';

interface VerificationResultProps {
  tone: string;
  icon: React.ReactNode;
  title: string;
  text?: string;
  action: string;
  onPress: () => void;
}

export function VerificationResult({ tone, icon, title, text, action, onPress }: VerificationResultProps) {
  const { colors } = useTheme();

  return (
    <View style={styles.resultContainer}>
      <View style={styles.resultBody}>
        <View style={[styles.halo, { backgroundColor: tone + '24' }]}>
          <View style={[styles.haloCore, { backgroundColor: tone, shadowColor: tone }]}>{icon}</View>
        </View>
        <Text style={[styles.resultTitle, { color: colors.text }]} accessibilityRole="header">{title}</Text>
        {!!text && <Text style={[styles.resultSub, { color: colors.textSecondary }]}>{text}</Text>}
      </View>
      <TouchableOpacity
        style={[styles.pillButton, { backgroundColor: colors.primary, shadowColor: colors.primary }]}
        onPress={onPress}
        accessibilityRole="button"
      >
        <Text style={[styles.pillButtonText, { color: colors.white }]}>{action}</Text>
      </TouchableOpacity>
    </View>
  );
}
