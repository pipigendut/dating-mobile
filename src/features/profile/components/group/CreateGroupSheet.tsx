/** Group Management "Name Your Group" bottom sheet that creates a new group. */
import React from 'react';
import { View, Text, TouchableOpacity, TextInput, ActivityIndicator, Modal } from 'react-native';
import { Users, Check, X } from 'lucide-react-native';
import { KeyboardSheet } from '../../../../shared/components/KeyboardSheet';
import { useTheme } from '../../../../shared/hooks/useTheme';
import { styles } from './CreateGroupSheet.styles';

interface CreateGroupSheetProps {
  visible: boolean;
  onClose: () => void;
  groupName: string;
  setGroupName: (name: string) => void;
  onCreate: (name: string) => void;
  isCreating: boolean;
}

export function CreateGroupSheet({ visible, onClose, groupName, setGroupName, onCreate, isCreating }: CreateGroupSheetProps) {
  const { colors } = useTheme();
  const canCreate = groupName.trim().length > 0;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardSheet style={styles.modalOverlay}>
        <TouchableOpacity
          style={styles.flex}
          activeOpacity={1}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Close"
        />
        <View style={[styles.modalSheet, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={[styles.modalHandle, { backgroundColor: colors.surface2 }]} />
          <View style={[styles.modalIcon, { backgroundColor: colors.primarySoft }]}>
            <Users size={24} color={colors.primaryText} />
          </View>
          <Text style={[styles.modalTitle, { color: colors.text }]}>Name Your Group</Text>
          <Text style={[styles.modalSub, { color: colors.textSecondary }]}>
            Choose a fun name that represents your squad!
          </Text>
          <TextInput
            style={[styles.textInput, { backgroundColor: colors.surface2, color: colors.text, borderColor: colors.border }]}
            placeholder="e.g. The Adventure Squad"
            placeholderTextColor={colors.textSecondary}
            value={groupName}
            onChangeText={setGroupName}
            maxLength={50}
            autoFocus
            accessibilityLabel="Group name"
          />
          <View style={styles.modalActions}>
            <TouchableOpacity
              style={[styles.modalBtn, { backgroundColor: colors.surface2, borderColor: colors.border, borderWidth: 1 }]}
              onPress={onClose}
              accessibilityRole="button"
            >
              <X size={18} color={colors.text} />
              <Text style={[styles.modalBtnText, { color: colors.text }]}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.modalBtn,
                canCreate
                  ? { backgroundColor: colors.primary, shadowColor: colors.primary, ...styles.redShadow }
                  : { backgroundColor: colors.surface2 },
              ]}
              onPress={() => groupName.trim() && onCreate(groupName.trim())}
              disabled={!groupName.trim() || isCreating}
              accessibilityRole="button"
              accessibilityState={{ disabled: !canCreate || isCreating, busy: isCreating }}
            >
              {isCreating ? (
                <ActivityIndicator size="small" color={colors.white} />
              ) : (
                <>
                  <Check size={18} color={canCreate ? colors.white : colors.textSecondary} strokeWidth={2.6} />
                  <Text style={[styles.modalBtnText, { color: canCreate ? colors.white : colors.textSecondary }]}>Create</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardSheet>
    </Modal>
  );
}
