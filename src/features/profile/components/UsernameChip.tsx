import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Check, Copy } from 'lucide-react-native';

import { font, glass } from '../../../shared/theme/theme';
import { useToastStore } from '../../../store/useToastStore';

/**
 * The user's own username over their card, with a copy button: they give it
 * to an event organizer to be invited. Only they see it.
 */
export default function UsernameChip({ username }: { username: string }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    await Clipboard.setStringAsync(username);
    setCopied(true);
    useToastStore.getState().showToast('Username copied', 'success');
  };

  return (
    <View style={styles.chip}>
      <Text style={styles.text} numberOfLines={1} accessibilityLabel={`Your username, ${username}. Only you see it.`}>
        @{username}
      </Text>
      <TouchableOpacity
        style={styles.copy}
        onPress={copy}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={copied ? 'Username copied' : 'Copy your username'}
      >
        {copied ? (
          <Check size={14} color="#4ADE80" strokeWidth={2.8} />
        ) : (
          <Copy size={14} color={glass.content} strokeWidth={2.2} />
        )}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    alignSelf: 'flex-start',
    marginVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 30,
    paddingLeft: 12,
    paddingRight: 4,
    borderRadius: 999,
    backgroundColor: glass.background,
    maxWidth: '100%',
  },
  text: { ...font('bold', 14), color: glass.content, flexShrink: 1 },
  copy: {
    width: 26,
    height: 26,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
});
