import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { Sparkles } from 'lucide-react-native';
import { Button } from '../../../shared/components/ui/Button';
import { OnboardingHeader } from '../../../shared/components/ui/OnboardingHeader';
import { UserData } from '../../../shared/types/user';
import { useMasterStore } from '../../../store/useMasterStore';
import { MasterItem } from '../../../services/api/master';
import { useTheme } from '../../../shared/hooks/useTheme';
import { font } from '../../../shared/theme/theme';

interface StepInterestsProps {
  userData: UserData;
  onNext: (data: Partial<UserData>) => void;
}

export default function StepInterests({ userData, onNext }: StepInterestsProps) {
  const { colors } = useTheme();
  const [interests, setInterests] = useState<MasterItem[]>(userData.interests || []);

  const { interests: availableInterests } = useMasterStore();

  const toggleInterest = (interest: MasterItem) => {
    if (interests.some(i => i.id === interest.id)) {
      setInterests(interests.filter((i) => i.id !== interest.id));
    } else if (interests.length < 10) {
      setInterests([...interests, interest]);
    }
  };

  const handleSubmit = () => {
    if (interests.length >= 3) {
      onNext({ interests });
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <OnboardingHeader 
          Icon={Sparkles}
          title="What are your interests?"
          subtitle="Select 3 to 10 interests"
        />

        <View style={styles.interestsContainer}>
          {availableInterests.map((interest: MasterItem) => {
            const isSelected = interests.some(i => i.id === interest.id);
            const isDisabled = !isSelected && interests.length >= 10;

            return (
              <TouchableOpacity
                key={interest.id}
                onPress={() => toggleInterest(interest)}
                disabled={isDisabled}
                style={[
                  styles.interestChip,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                  isSelected && { borderColor: colors.primary, backgroundColor: colors.primary },
                  isDisabled && styles.disabledChip
                ]}
              >
                <Text style={[
                  styles.interestText,
                  { color: colors.textSecondary },
                  isSelected && { color: colors.white }
                ]}>
                  {interest.icon} {interest.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={[
          styles.infoBox,
          { backgroundColor: colors.surface, borderColor: colors.border },
          interests.length < 3 && { backgroundColor: colors.primarySoft, borderColor: colors.primary }
        ]}>
          <Text style={[
            styles.infoText,
            { color: colors.text },
            interests.length < 3 && { color: colors.primaryText }
          ]}>
            <Text style={styles.infoStrong}>Selected: {interests.length}/10</Text>
            {interests.length < 3 && ` - Select at least ${3 - interests.length} more`}
          </Text>
        </View>
      </ScrollView>

      <Button
        title="Continue"
        onPress={handleSubmit}
        disabled={interests.length < 3}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'space-between',
  },
  interestsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    justifyContent: 'center',
    marginBottom: 20,
  },
  interestChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 25,
    borderWidth: 2,
  },
  disabledChip: {
    opacity: 0.5,
  },
  interestText: {
    ...font('semibold', 14),
  },
  infoBox: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 20,
  },
  infoStrong: {
    ...font('bold', 13),
  },
  infoText: {
    ...font('regular', 13),
    textAlign: 'center',
  },
});
