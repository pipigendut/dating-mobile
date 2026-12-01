/** The Report and Block buttons at the end of ExpandedProfileModal. */
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ban, Flag } from 'lucide-react-native';

import { useTheme } from '../../../../shared/hooks/useTheme';
import { font } from '../../../../shared/theme/theme';

export function SafetyLinks({
  isGroup,
  name,
  onReport,
  onBlock,
}: {
  isGroup: boolean;
  name: string;
  onReport?: () => void;
  onBlock?: () => void;
}) {
  const { colors } = useTheme();
  return (
    <View style={styles.safety}>
      {onReport && (
        <TouchableOpacity
          style={styles.safetyButton}
          onPress={onReport}
          accessibilityRole="button"
          accessibilityLabel={isGroup ? 'Report this group' : `Report ${name || 'this person'}`}
        >
          <Flag size={16} color={colors.textSecondary} />
          <Text style={[styles.reportText, { color: colors.textSecondary }]}>
            {isGroup ? 'Report this group' : `Report ${name || 'this person'}`}
          </Text>
        </TouchableOpacity>
      )}
      {onBlock && (
        <TouchableOpacity
          style={styles.safetyButton}
          onPress={onBlock}
          accessibilityRole="button"
          accessibilityLabel={isGroup ? 'Block this group' : `Block ${name || 'this person'}`}
        >
          <Ban size={16} color={colors.primaryText} />
          <Text style={[styles.blockText, { color: colors.primaryText }]}>
            {isGroup ? 'Block this group' : `Block ${name || 'this person'}`}
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  safety: {
    paddingTop: 6,
    alignItems: 'center',
  },
  safetyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 44,
    paddingHorizontal: 16,
  },
  reportText: {
    ...font('semibold', 15),
  },
  blockText: {
    ...font('bold', 15),
  },
});
