import React, { useState } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Button } from '../../../shared/components/ui/Button';
import { OnboardingHeader } from '../../../shared/components/ui/OnboardingHeader';
import { UserData } from '../../../shared/types/user';
import { useMasterStore } from '../../../store/useMasterStore';
import { MasterItem } from '../../../services/api/master';
import { useTheme } from '../../../shared/hooks/useTheme';
import OptionRow from './OptionRow';

interface StepGenderProps {
  userData: UserData;
  onNext: (data: Partial<UserData>) => void;
}

export default function StepGender({ userData, onNext }: StepGenderProps) {
  const { colors } = useTheme();
  const [gender, setGender] = useState<MasterItem | undefined>(userData.gender);

  const { genders: genderOptions } = useMasterStore();

  const handleSubmit = () => {
    if (gender) {
      onNext({ gender });
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <OnboardingHeader
          title="What's your gender?"
          subtitle="This will be shown on your profile"
        />

        <View style={styles.options} accessibilityRole="radiogroup" accessibilityLabel="Gender">
          {genderOptions.map((option: MasterItem) => (
            <OptionRow
              key={option.id}
              role="radio"
              emoji={option.icon}
              label={option.name}
              selected={gender?.id === option.id}
              onPress={() => setGender(option)}
            />
          ))}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Button
          title="Continue"
          onPress={handleSubmit}
          disabled={!gender}
        />
      </View>
    </View>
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
  options: {
    gap: 10,
  },
  footer: {
    paddingTop: 12,
    paddingBottom: 16,
  },
});
