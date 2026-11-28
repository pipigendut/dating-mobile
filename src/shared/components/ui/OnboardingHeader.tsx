import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { LucideIcon } from 'lucide-react-native';
import { useTheme } from '../../hooks/useTheme';
import { font } from '../../theme/theme';

interface OnboardingHeaderProps {
  /** Shown in a tinted tile above the title; leave it out for a title-only header. */
  Icon?: LucideIcon;
  title: string;
  subtitle?: string;
  iconColor?: string;
}

export const OnboardingHeader = ({
  Icon,
  title,
  subtitle,
  iconColor,
}: OnboardingHeaderProps) => {
  const { colors } = useTheme();

  return (
    <View style={styles.header}>
      {Icon && (
        <View style={[styles.iconTile, { backgroundColor: colors.primarySoft }]}>
          <Icon size={28} color={iconColor ?? colors.primaryText} strokeWidth={2.2} />
        </View>
      )}
      <View style={styles.titleBlock}>
        <Text style={[styles.title, { color: colors.text }]} accessibilityRole="header">{title}</Text>
        {subtitle && (
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            {subtitle}
          </Text>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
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
  title: {
    ...font('extrabold', 28, 34),
    letterSpacing: -0.5,
  },
  subtitle: {
    ...font('regular', 15, 22),
  },
});
