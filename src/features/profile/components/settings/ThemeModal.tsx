/** Settings "Change Theme" modal: light, dark or follow the system. */
import React from 'react';
import { View, Text, Modal, TouchableOpacity, StyleSheet } from 'react-native';
import { X, Sun, Moon, Monitor, Check } from 'lucide-react-native';
import { ThemeMode } from '../../../../store/useThemeStore';
import { useTheme } from '../../../../shared/hooks/useTheme';
import { font, radius } from '../../../../shared/theme/theme';
import { styles as screenStyles } from '../../screens/SettingsScreen.styles';

export const themeOptions: { id: ThemeMode; label: string; Icon: any; desc: string }[] = [
  { id: 'light', label: 'Light', Icon: Sun, desc: 'Always light mode' },
  { id: 'dark', label: 'Dark', Icon: Moon, desc: 'Always dark mode' },
  { id: 'system', label: 'System', Icon: Monitor, desc: 'Follow device settings' },
];

interface ThemeModalProps {
  visible: boolean;
  themeMode: ThemeMode;
  onSelect: (mode: ThemeMode) => void;
  onClose: () => void;
}

export function ThemeModal({ visible, themeMode, onSelect, onClose }: ThemeModalProps) {
  const { colors } = useTheme();

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={screenStyles.subModalOverlay}>
        <View style={[screenStyles.subModalContent, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={screenStyles.subModalHeader}>
            <Text style={[screenStyles.subModalTitle, { color: colors.text }]}>Change Theme</Text>
            <TouchableOpacity onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" hitSlop={12}>
              <X size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>
          <View style={styles.themeList}>
            {themeOptions.map((option) => (
              <TouchableOpacity
                key={option.id}
                style={[
                  styles.themeItem,
                  { backgroundColor: colors.surface2, borderColor: colors.border },
                  themeMode === option.id && { backgroundColor: colors.primarySoft, borderColor: colors.primary },
                ]}
                onPress={() => {
                  onSelect(option.id);
                  onClose();
                }}
              >
                <View style={styles.themeItemLeft}>
                  <View style={[
                    styles.themeIconBox,
                    { backgroundColor: themeMode === option.id ? colors.primary : colors.surface }
                  ]}>
                    <option.Icon size={20} color={themeMode === option.id ? colors.white : colors.textSecondary} />
                  </View>
                  <View>
                    <Text style={[styles.themeItemLabel, { color: colors.text }]}>{option.label}</Text>
                    <Text style={[styles.themeItemDesc, { color: colors.textSecondary }]}>{option.desc}</Text>
                  </View>
                </View>
                {themeMode === option.id && <Check size={20} color={colors.primary} />}
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  themeList: {
    gap: 12,
  },
  themeItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 14,
    borderRadius: radius.control,
    borderWidth: 1,
  },
  themeItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  themeIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  themeItemLabel: {
    ...font('bold', 15),
  },
  themeItemDesc: {
    ...font('regular', 12),
    marginTop: 2,
  },
});
