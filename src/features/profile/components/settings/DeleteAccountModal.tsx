/** Settings "Confirm Deletion" modal: the user types DELETE to delete the account. */
import React from 'react';
import { View, Text, Modal, TouchableOpacity, TextInput, StyleSheet } from 'react-native';
import { X } from 'lucide-react-native';
import { useTheme } from '../../../../shared/hooks/useTheme';
import { font, radius } from '../../../../shared/theme/theme';
import { styles as screenStyles } from '../../screens/SettingsScreen.styles';

interface DeleteAccountModalProps {
  visible: boolean;
  deleteConfirmText: string;
  setDeleteConfirmText: (text: string) => void;
  onClose: () => void;
  onConfirm: () => void;
}

export function DeleteAccountModal({ visible, deleteConfirmText, setDeleteConfirmText, onClose, onConfirm }: DeleteAccountModalProps) {
  const { colors } = useTheme();

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={screenStyles.subModalOverlay}>
        <View style={[screenStyles.subModalContent, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={screenStyles.subModalHeader}>
            <Text style={[screenStyles.subModalTitle, { color: colors.text }]}>Confirm Deletion</Text>
            <TouchableOpacity onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" hitSlop={12}>
              <X size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>
          <View style={styles.deleteBody}>
            <Text style={[styles.deleteText, { color: colors.textSecondary }]}>
              Data will be deleted permanently, please type word <Text style={[styles.deleteWord, { color: colors.text }]}>DELETE</Text> in the text field below to confirm deletion of an object.
            </Text>
            <TextInput
              style={[styles.deleteInput, { borderColor: colors.border, color: colors.text, backgroundColor: colors.background }]}
              placeholder="DELETE"
              placeholderTextColor={colors.textSecondary}
              value={deleteConfirmText}
              onChangeText={setDeleteConfirmText}
              autoCapitalize="characters"
            />
            <View style={styles.subModalFooter}>
              <TouchableOpacity style={[styles.cancelBtn, { borderColor: colors.border }]} onPress={onClose}>
                <Text style={[styles.cancelBtnText, { color: colors.textSecondary }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.deleteConfirmBtn, { backgroundColor: colors.primary }, deleteConfirmText !== 'DELETE' && styles.disabledBtn]}
                disabled={deleteConfirmText !== 'DELETE'}
                onPress={onConfirm}
              >
                <Text style={styles.deleteConfirmBtnText}>Delete</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  deleteBody: {
    gap: 20,
  },
  deleteText: {
    ...font('regular', 15, 22),
  },
  deleteWord: {
    ...font('extrabold', 15, 22),
  },
  deleteInput: {
    ...font('semibold', 16),
    borderWidth: 1,
    borderRadius: radius.control,
    padding: 12,
  },
  subModalFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
    marginTop: 10,
  },
  cancelBtn: {
    paddingHorizontal: 20,
    minHeight: 44,
    justifyContent: 'center',
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  cancelBtnText: {
    ...font('bold', 15),
  },
  deleteConfirmBtn: {
    paddingHorizontal: 20,
    minHeight: 44,
    justifyContent: 'center',
    borderRadius: radius.pill,
  },
  disabledBtn: {
    opacity: 0.5,
  },
  deleteConfirmBtnText: {
    ...font('extrabold', 15),
    color: '#FFFFFF',
  },
});
