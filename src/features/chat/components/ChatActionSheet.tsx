/** The chat's "more" bottom sheet: unmatch, report, block or unblock, cancel. */
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform, Modal } from 'react-native';
import { Colors, font, radius } from '../../../shared/theme/theme';

interface Props {
  visible: boolean;
  colors: Colors;
  isGroup: boolean;
  blockedByMe: boolean;
  onClose: () => void;
  onUnmatch: () => void;
  onReport: () => void;
  onBlock: () => void;
  onUnblock: () => void;
}

export function ChatActionSheet({ visible, colors, isGroup, blockedByMe, onClose, onUnmatch, onReport, onBlock, onUnblock }: Props) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <TouchableOpacity
        style={styles.modalOverlay}
        activeOpacity={1}
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel="Close menu"
      >
        <View style={[styles.actionSheet, { backgroundColor: colors.surface }]}>
          <View style={[styles.actionSheetHandle, { backgroundColor: colors.surface2 }]} />
          <TouchableOpacity
            style={[styles.actionButton, { borderBottomColor: colors.border }]}
            onPress={onUnmatch}
            accessibilityRole="button"
          >
            <Text style={[styles.actionButtonText, { color: colors.text }]}>Unmatch</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionButton, { borderBottomColor: colors.border }]}
            onPress={onReport}
            accessibilityRole="button"
          >
            <Text style={[styles.actionButtonText, { color: colors.error }]}>
              {isGroup ? 'Report Group' : 'Report User'}
            </Text>
          </TouchableOpacity>

          {blockedByMe ? (
            <TouchableOpacity
              style={[styles.actionButton, { borderBottomColor: colors.border }]}
              onPress={onUnblock}
              accessibilityRole="button"
            >
              <Text style={[styles.actionButtonText, { color: colors.text }]}>
                {isGroup ? 'Unblock Group' : 'Unblock User'}
              </Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={[styles.actionButton, { borderBottomColor: colors.border }]}
              onPress={onBlock}
              accessibilityRole="button"
            >
              <Text style={[styles.actionButtonText, { color: colors.error }]}>
                {isGroup ? 'Block Group' : 'Block User'}
              </Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={[styles.actionButton, styles.cancelButton, { backgroundColor: colors.surface2 }]}
            onPress={onClose}
            accessibilityRole="button"
          >
            <Text style={[styles.cancelButtonText, { color: colors.text }]}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  actionSheet: {
    borderTopLeftRadius: radius.card,
    borderTopRightRadius: radius.card,
    padding: 20,
    paddingBottom: Platform.OS === 'ios' ? 40 : 20,
  },
  actionSheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 20,
  },
  actionButton: {
    paddingVertical: 18,
    borderBottomWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
  },
  actionButtonText: {
    ...font('semibold', 16),
  },
  cancelButton: {
    borderBottomWidth: 0,
    marginTop: 15,
    borderRadius: radius.pill,
  },
  cancelButtonText: {
    ...font('bold', 16),
  },
});
