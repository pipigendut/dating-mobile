import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { FileText } from 'lucide-react-native';
import { Button } from '../../../shared/components/ui/Button';
import { OnboardingHeader } from '../../../shared/components/ui/OnboardingHeader';
import { UserData } from '../../../shared/types/user';
import { useTheme } from '../../../shared/hooks/useTheme';
import { font } from '../../../shared/theme/theme';

interface StepBioProps {
  userData: UserData;
  onNext: (data: Partial<UserData>) => void;
}

export default function StepBio({ userData, onNext }: StepBioProps) {
  const { colors } = useTheme();
  const [bio, setBio] = useState(userData.bio || '');
  const maxLength = 500;

  const handleSubmit = () => {
    onNext({ bio: bio.trim() || undefined });
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <ScrollView showsVerticalScrollIndicator={false}>
        <OnboardingHeader 
          Icon={FileText}
          title="Tell us about yourself"
          subtitle="Write a short bio (optional)"
        />

        <View style={styles.inputContainer}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Your Bio</Text>
          <TextInput
            style={[styles.input, { backgroundColor: colors.surface, color: colors.text, borderColor: colors.border }]}
            placeholder="Tell potential matches about your interests, hobbies, what you're looking for..."
            placeholderTextColor={colors.textSecondary}
            multiline
            numberOfLines={10}
            textAlignVertical="top"
            value={bio}
            onChangeText={(text) => setBio(text.slice(0, maxLength))}
          />
          <View style={styles.counterRow}>
            <Text style={[styles.hint, { color: colors.textSecondary }]}>Make it interesting and authentic!</Text>
            <Text style={[styles.counter, { color: colors.textSecondary }]}>{bio.length}/{maxLength}</Text>
          </View>
        </View>

        <View style={[styles.tipBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.tipText, { color: colors.textSecondary }]}>
            <Text style={[styles.tipTitle, { color: colors.text }]}>Tip:</Text> Mention your hobbies, favorite activities, or what makes you unique. Be yourself!
          </Text>
        </View>
      </ScrollView>

      <Button title="Continue" onPress={handleSubmit} />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'space-between',
  },
  inputContainer: {
    flex: 1,
    marginTop: 30,
    marginBottom: 20,
  },
  label: {
    ...font('semibold', 14),
    marginBottom: 8,
  },
  input: {
    minHeight: 180,
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    ...font('regular', 16),
  },
  counterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  hint: {
    ...font('regular', 12),
  },
  counter: {
    ...font('regular', 12),
  },
  tipBox: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 20,
  },
  tipText: {
    ...font('regular', 13, 18),
  },
  tipTitle: {
    ...font('bold', 13, 18),
  },
});
