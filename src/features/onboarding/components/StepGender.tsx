import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { Check } from 'lucide-react-native';
import { Button } from '../../../shared/components/ui/Button';
import { OnboardingHeader } from '../../../shared/components/ui/OnboardingHeader';
import { UserData } from '../../../shared/types/user';
import { useMasterStore } from '../../../store/useMasterStore';
import { MasterItem } from '../../../services/api/master';
import { useTheme } from '../../../shared/hooks/useTheme';
import { font } from '../../../shared/theme/theme';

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
          {genderOptions.map((option: MasterItem) => {
            const isSelected = gender?.id === option.id;
            return (
              <TouchableOpacity
                key={option.id}
                onPress={() => setGender(option)}
                activeOpacity={0.8}
                accessibilityRole="radio"
                accessibilityLabel={option.name}
                accessibilityState={{ checked: isSelected }}
                style={[
                  styles.option,
                  isSelected
                    ? { backgroundColor: colors.primarySoft, borderColor: colors.primary }
                    : { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <Text style={styles.optionEmoji} accessibilityElementsHidden importantForAccessibility="no">{option.icon}</Text>
                <Text style={[styles.optionLabel, { color: colors.text }]}>{option.name}</Text>
                {isSelected && (
                  <View style={[styles.checkCircle, { backgroundColor: colors.primary }]}>
                    <Check size={15} color={colors.white} strokeWidth={3.2} />
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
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
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    height: 62,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1.5,
  },
  optionEmoji: {
    fontSize: 24,
    width: 30,
    textAlign: 'center',
  },
  optionLabel: {
    ...font('bold', 16),
    flex: 1,
  },
  checkCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    justifyContent: 'center',
    alignItems: 'center',
  },
  footer: {
    paddingTop: 12,
    paddingBottom: 16,
  },
});
