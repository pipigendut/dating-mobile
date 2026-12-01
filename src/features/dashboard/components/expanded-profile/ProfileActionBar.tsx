/** The Pass, Crush and Like buttons floating at the bottom of ExpandedProfileModal. */
import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Heart, Star, X } from 'lucide-react-native';

import { useTheme } from '../../../../shared/hooks/useTheme';
import { radius } from '../../../../shared/theme/theme';

/** The color fully transparent: "#RRGGBB" or "#RRGGBBAA" → "#RRGGBB00". */
function transparent(hex: string): string {
  return /^#[0-9a-f]{6}/i.test(hex) ? `${hex.slice(0, 7)}00` : 'transparent';
}

export function ProfileActionBar({
  bottom,
  onPass,
  onCrush,
  onLike,
}: {
  bottom: number;
  onPass?: () => void;
  onCrush?: () => void;
  onLike?: () => void;
}) {
  const { colors } = useTheme();
  return (
    <View style={[styles.actions, { paddingBottom: Math.max(bottom, 16) }]} pointerEvents="box-none">
      <LinearGradient
        colors={[transparent(colors.background), colors.background]}
        locations={[0, 0.55]}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />
      <View style={styles.actionRow}>
        {onPass && (
          <TouchableOpacity
            style={[styles.pill, { backgroundColor: colors.surface2, borderColor: colors.border }]}
            accessibilityRole="button"
            accessibilityLabel="Pass"
            onPress={onPass}
          >
            <X size={28} color={colors.text} strokeWidth={2.8} />
          </TouchableOpacity>
        )}
        {onCrush && (
          <TouchableOpacity
            style={[styles.crush, { backgroundColor: colors.crush, shadowColor: colors.crush }]}
            accessibilityRole="button"
            accessibilityLabel="Crush"
            onPress={onCrush}
          >
            <Star size={21} color={colors.white} fill={colors.white} />
          </TouchableOpacity>
        )}
        {onLike && (
          <TouchableOpacity
            style={[styles.pill, styles.like, { backgroundColor: colors.primary, shadowColor: colors.primary }]}
            accessibilityRole="button"
            accessibilityLabel="Like"
            onPress={onLike}
          >
            <Heart size={28} color={colors.white} fill={colors.white} />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  actions: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingTop: 46,
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 14,
  },
  pill: {
    width: 88,
    height: 58,
    borderRadius: radius.pill,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  like: {
    borderColor: 'rgba(255, 255, 255, 0.3)',
    elevation: 8,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.45,
    shadowRadius: 10,
  },
  crush: {
    width: 50,
    height: 50,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 6,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
  },
});
