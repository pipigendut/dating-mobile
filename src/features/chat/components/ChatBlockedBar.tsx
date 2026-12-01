/** Bottom bar of a chat locked by a block, with an Unblock button when you blocked. */
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Ban } from 'lucide-react-native';
import { Colors, font, radius } from '../../../shared/theme/theme';

interface Props {
  colors: Colors;
  blockedByMe: boolean;
  isGroup: boolean;
  onUnblock: () => void;
  isWorking: boolean;
}

/** Shown instead of the input when a block locked the chat. */
export const ChatBlockedBar = ({ colors, blockedByMe, isGroup, onUnblock, isWorking }: Props) => (
  <View style={[styles.blockedBar, { borderTopColor: colors.border }]}>
    <Ban color={colors.textSecondary} size={18} />
    <Text style={[styles.blockedText, { color: colors.textSecondary }]}>
      {blockedByMe
        ? `You blocked this ${isGroup ? 'group' : 'person'}. Unblock to send messages.`
        : "You can't reply to this conversation."}
    </Text>
    {blockedByMe && (
      <TouchableOpacity
        style={[styles.unblockButton, { backgroundColor: colors.surface2 }]}
        onPress={onUnblock}
        disabled={isWorking}
        accessibilityRole="button"
        accessibilityLabel="Unblock"
      >
        {isWorking
          ? <ActivityIndicator size="small" color={colors.primary} />
          : <Text style={[styles.unblockText, { color: colors.text }]}>Unblock</Text>}
      </TouchableOpacity>
    )}
  </View>
);

const styles = StyleSheet.create({
  blockedBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
  },
  blockedText: {
    ...font('medium', 13, 18),
    flex: 1,
  },
  unblockButton: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unblockText: {
    ...font('bold', 14),
  },
});
