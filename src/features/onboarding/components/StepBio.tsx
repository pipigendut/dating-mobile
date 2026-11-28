import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { FileText } from 'lucide-react-native';
import { Button } from '../../../shared/components/ui/Button';
import { OnboardingHeader } from '../../../shared/components/ui/OnboardingHeader';
import { UserData } from '../../../shared/types/user';
import { useTheme } from '../../../shared/hooks/useTheme';
import { font, radius } from '../../../shared/theme/theme';

interface StepBioProps {
  userData: UserData;
  onNext: (data: Partial<UserData>) => void;
  /** Bio is the last step: its button completes the registration. */
  isSubmitting?: boolean;
}

const MAX_LENGTH = 500;

export default function StepBio({ userData, onNext, isSubmitting }: StepBioProps) {
  const { colors } = useTheme();
  const [bio, setBio] = useState(userData.bio || '');

  return (
    // The footer sits inside the avoiding view so Continue rides above the keyboard.
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <OnboardingHeader
          Icon={FileText}
          title="Tell us about yourself"
          subtitle="Write a short bio (optional)"
        />

        <View style={styles.field}>
          <Text style={[styles.label, { color: colors.text }]} nativeID="bioLabel">Your Bio</Text>
          <TextInput
            style={[styles.input, { backgroundColor: colors.surface, color: colors.text, borderColor: colors.border }]}
            placeholder="Tell potential matches about your interests, hobbies, what you're looking for..."
            placeholderTextColor={colors.textSecondary}
            multiline
            textAlignVertical="top"
            maxLength={MAX_LENGTH}
            value={bio}
            onChangeText={setBio}
            accessibilityLabel="Your Bio"
            accessibilityLabelledBy="bioLabel"
          />
          <View style={styles.counterRow}>
            <Text style={[styles.hint, { color: colors.textSecondary }]}>Make it interesting and authentic!</Text>
            <Text style={[styles.hint, { color: colors.textSecondary }]}>{bio.length}/{MAX_LENGTH}</Text>
          </View>
        </View>

        <View style={[styles.infoCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.infoText, { color: colors.textSecondary }]}>
            <Text style={[styles.infoStrong, { color: colors.text }]}>Tip:</Text> Mention your hobbies, favorite activities, or what makes you unique. Be yourself!
          </Text>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Button
          title={isSubmitting ? 'Completing Setup...' : 'Complete Setup'}
          onPress={() => onNext({ bio: bio.trim() || undefined })}
          loading={isSubmitting}
          disabled={isSubmitting}
        />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: 18,
    paddingBottom: 24,
    gap: 22,
  },
  field: {
    gap: 8,
  },
  label: {
    ...font('bold', 13),
    paddingLeft: 4,
  },
  input: {
    ...font('medium', 15, 22),
    height: 168,
    paddingTop: 16,
    paddingBottom: 16,
    paddingHorizontal: 18,
    borderRadius: radius.section,
    borderWidth: 1,
  },
  counterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  hint: {
    ...font('semibold', 12),
  },
  infoCard: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: radius.section,
    borderWidth: 1,
  },
  infoStrong: {
    ...font('extrabold', 13, 19),
  },
  infoText: {
    ...font('regular', 13, 19),
  },
  footer: {
    paddingTop: 12,
    paddingBottom: 16,
  },
});
