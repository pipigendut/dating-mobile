import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { Button } from '../../../shared/components/ui/Button';
import { OnboardingHeader } from '../../../shared/components/ui/OnboardingHeader';
import { UserData } from '../../../shared/types/user';
import { useMasterStore } from '../../../store/useMasterStore';
import { MasterItem } from '../../../services/api/master';
import { useTheme } from '../../../shared/hooks/useTheme';
import { font } from '../../../shared/theme/theme';
import SelectChip from './SelectChip';

interface StepInterestsProps {
  userData: UserData;
  onNext: (data: Partial<UserData>) => void;
}

const MIN_INTERESTS = 3;
const MAX_INTERESTS = 5;

export default function StepInterests({ userData, onNext }: StepInterestsProps) {
  const { colors } = useTheme();
  const [interests, setInterests] = useState<MasterItem[]>(userData.interests || []);

  const { interests: availableInterests } = useMasterStore();

  const toggle = (interest: MasterItem) => {
    setInterests(current => {
      if (current.some(i => i.id === interest.id)) {
        return current.filter(i => i.id !== interest.id);
      }
      return current.length < MAX_INTERESTS ? [...current, interest] : current;
    });
  };

  const handleSubmit = () => {
    if (interests.length >= MIN_INTERESTS) {
      onNext({ interests });
    }
  };

  const isFull = interests.length >= MAX_INTERESTS;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <OnboardingHeader
          title="What are your interests?"
          subtitle={`Select ${MIN_INTERESTS} to ${MAX_INTERESTS} interests`}
        />

        <View style={styles.chips} accessibilityLabel="Interests">
          {availableInterests.map((interest: MasterItem) => {
            const isSelected = interests.some(i => i.id === interest.id);
            return (
              <SelectChip
                key={interest.id}
                emoji={interest.icon}
                label={interest.name}
                selected={isSelected}
                disabled={isFull && !isSelected}
                onPress={() => toggle(interest)}
              />
            );
          })}
        </View>

        <Text style={[styles.counter, { color: colors.textSecondary }]} accessibilityLiveRegion="polite">
          Selected: <Text style={{ color: colors.text }}>{interests.length}/{MAX_INTERESTS}</Text>
        </Text>
      </ScrollView>

      <View style={styles.footer}>
        <Button
          title="Continue"
          onPress={handleSubmit}
          disabled={interests.length < MIN_INTERESTS}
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
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  counter: {
    ...font('bold', 13),
    textAlign: 'center',
  },
  footer: {
    paddingTop: 12,
    paddingBottom: 16,
  },
});
