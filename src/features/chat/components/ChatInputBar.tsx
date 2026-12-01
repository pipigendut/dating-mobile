/** The chat's message composer: photo button, text field with GIF button, and send button. */
import React from 'react';
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Send, Image as ImageIcon } from 'lucide-react-native';
import type { Colors } from '../../../shared/theme/theme';
import { styles } from './ChatInputBar.styles';
import { chatShared } from './chatShared.styles';

interface Props {
  colors: Colors;
  placeholder: string;
  inputText: string;
  handleInputChange: (text: string) => void;
  handleSend: () => void;
  handleToggleGifs: () => void;
  handleAttach: () => void;
  isAttaching: boolean;
  photosLocked: boolean;
  explainPhotos: () => void;
}

export const ChatInputBar = ({ colors, placeholder, inputText, handleInputChange, handleSend, handleToggleGifs, handleAttach, isAttaching, photosLocked, explainPhotos }: Props) => {
  const canSend = !!inputText.trim();
  return (
    <View style={styles.inputContainer}>
      <TouchableOpacity
        style={[chatShared.roundButton, styles.inputButton, { backgroundColor: colors.surface, borderColor: colors.border }, photosLocked && styles.photosLocked]}
        onPress={photosLocked ? explainPhotos : handleAttach}
        disabled={isAttaching}
        accessibilityRole="button"
        accessibilityLabel={photosLocked ? 'Send a photo, for subscribers' : 'Send a photo'}
      >
        {isAttaching
          ? <ActivityIndicator size="small" color={colors.textSecondary} />
          : <ImageIcon color={colors.text} size={20} />}
      </TouchableOpacity>

      <View style={[styles.inputPill, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <TextInput
          style={[styles.input, { color: colors.text }]}
          placeholder={placeholder}
          placeholderTextColor={colors.textSecondary}
          value={inputText}
          onChangeText={handleInputChange}
          accessibilityLabel="Message"
          multiline
        />
        <TouchableOpacity
          style={[styles.gifButton, { borderColor: colors.textSecondary }]}
          onPress={() => handleToggleGifs()}
          hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
          accessibilityRole="button"
          accessibilityLabel="Send a GIF"
        >
          <Text style={[styles.gifButtonText, { color: colors.textSecondary }]}>GIF</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity
        style={[
          chatShared.roundButton,
          styles.inputButton,
          styles.sendButton,
          { backgroundColor: colors.primary, shadowColor: colors.primary },
          !canSend && styles.sendButtonDisabled,
        ]}
        onPress={handleSend}
        disabled={!canSend}
        accessibilityRole="button"
        accessibilityLabel="Send"
        accessibilityState={{ disabled: !canSend }}
      >
        <Send color={colors.white} size={20} />
      </TouchableOpacity>
    </View>
  );
};
