/** Settings "Change App Icon" modal (its row is commented out on the screen for now). */
import React from 'react';
import { View, Text, Modal, TouchableOpacity, StyleSheet } from 'react-native';
import { X } from 'lucide-react-native';
import { useTheme } from '../../../../shared/hooks/useTheme';
import { font } from '../../../../shared/theme/theme';
import { styles as screenStyles } from '../../screens/SettingsScreen.styles';

const appIcons = [
  { id: 'default', label: 'Default', color: '#ef4444' },
  { id: 'dark', label: 'Dark', color: '#1f2937' },
  { id: 'gold', label: 'Gold', color: '#fbbf24' },
];

export function AppIconModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { colors } = useTheme();

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={screenStyles.subModalOverlay}>
        <View style={[screenStyles.subModalContent, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={screenStyles.subModalHeader}>
            <Text style={[screenStyles.subModalTitle, { color: colors.text }]}>Change App Icon</Text>
            <TouchableOpacity onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" hitSlop={12}>
              <X size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>
          <View style={styles.iconGrid}>
            {appIcons.map((icon) => (
              <TouchableOpacity key={icon.id} style={styles.iconItem} onPress={onClose}>
                <View style={[styles.iconBox, { backgroundColor: icon.color }]} />
                <Text style={[styles.iconLabel, { color: colors.text }]}>{icon.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  iconGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 20,
    justifyContent: 'center',
  },
  iconItem: {
    alignItems: 'center',
    gap: 8,
  },
  iconBox: {
    width: 60,
    height: 60,
    borderRadius: 15,
  },
  iconLabel: {
    ...font('medium', 12),
  },
});
