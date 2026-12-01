/** Edit Profile username card: the @handle field, its lock and its hint or error. */
import React from 'react';
import { View, Text, TextInput, StyleSheet } from 'react-native';
import { Lock } from 'lucide-react-native';

import { useTheme } from '../../../../shared/hooks/useTheme';
import { font } from '../../../../shared/theme/theme';
import { formatChangeDate, USERNAME_MAX, USERNAME_RULES, usernameInput } from '../../../../shared/username';
import { inputColors, styles as screenStyles } from '../../screens/EditProfileScreen.styles';

interface UsernameCardProps {
  username: string;
  setUsername: (value: string) => void;
  usernameError: string | undefined;
  setUsernameError: (value: string | undefined) => void;
  usernameLockedUntil: string | undefined;
}

export function UsernameCard({ username, setUsername, usernameError, setUsernameError, usernameLockedUntil }: UsernameCardProps) {
  const { colors } = useTheme();

  return (
    <View style={[screenStyles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={screenStyles.genderRow}>
        <Text style={[screenStyles.label, { color: colors.textSecondary }]}>Username</Text>
        {usernameLockedUntil && <Lock size={15} color={colors.textSecondary} accessibilityLabel="Locked for now" />}
      </View>
      <View
        style={[
          screenStyles.input,
          styles.handle,
          inputColors(colors),
          usernameError && { borderColor: colors.error, borderWidth: 1.5 },
          usernameLockedUntil && styles.handleLocked,
        ]}
      >
        <Text style={[styles.handleAt, { color: colors.textSecondary }]}>@</Text>
        <TextInput
          style={[styles.handleInput, { color: colors.text }]}
          value={username}
          onChangeText={(text) => {
            setUsername(usernameInput(text));
            setUsernameError(undefined);
          }}
          editable={!usernameLockedUntil}
          maxLength={USERNAME_MAX}
          autoCapitalize="none"
          autoCorrect={false}
          spellCheck={false}
          placeholder="username"
          placeholderTextColor={colors.textSecondary}
          accessibilityLabel="Username"
          accessibilityHint={usernameError}
        />
      </View>
      <Text style={[styles.handleHint, { color: usernameError ? colors.error : colors.textSecondary }]}>
        {usernameError ??
          (usernameLockedUntil
            ? `You can change it again on ${formatChangeDate(usernameLockedUntil)}.`
            : `${USERNAME_RULES} You can change it once every 30 days.`)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  handle: { flexDirection: 'row', alignItems: 'center' },
  handleLocked: { opacity: 0.6 },
  handleAt: { ...font('bold', 15), marginRight: 2 },
  handleInput: { ...font('semibold', 15), flex: 1, minWidth: 0, height: '100%', padding: 0 },
  handleHint: { ...font('medium', 12, 17), marginTop: -4 },
});
