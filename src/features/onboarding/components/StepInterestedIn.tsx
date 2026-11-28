import React, { useState } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Button } from '../../../shared/components/ui/Button';
import { OnboardingHeader } from '../../../shared/components/ui/OnboardingHeader';
import { UserData } from '../../../shared/types/user';
import { useMasterStore } from '../../../store/useMasterStore';
import { MasterItem } from '../../../services/api/master';
import { useTheme } from '../../../shared/hooks/useTheme';
import OptionRow from './OptionRow';

interface StepInterestedInProps {
  userData: UserData;
  onNext: (data: Partial<UserData>) => void;
}

export default function StepInterestedIn({ userData, onNext }: StepInterestedInProps) {
  const { colors } = useTheme();
  const [interestedIn, setInterestedIn] = useState<MasterItem[]>(userData.interestedGenders || []);

  const { genders: options } = useMasterStore();

  const toggle = (value: MasterItem) => {
    setInterestedIn(current =>
      current.some(g => g.id === value.id)
        ? current.filter(g => g.id !== value.id)
        : [...current, value]
    );
  };

  const handleSubmit = () => {
    if (interestedIn.length > 0) {
      onNext({ interestedGenders: interestedIn });
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <OnboardingHeader
          title="Who are you interested in?"
          subtitle="Select all that apply"
        />

        <View style={styles.options} accessibilityLabel="Interested in">
          {options.map((option: MasterItem) => (
            <OptionRow
              key={option.id}
              role="checkbox"
              emoji={option.icon}
              label={option.name}
              selected={interestedIn.some(g => g.id === option.id)}
              onPress={() => toggle(option)}
            />
          ))}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Button
          title="Continue"
          onPress={handleSubmit}
          disabled={interestedIn.length === 0}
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
