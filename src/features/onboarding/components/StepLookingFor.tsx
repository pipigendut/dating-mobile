import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { Button } from '../../../shared/components/ui/Button';
import { OnboardingHeader } from '../../../shared/components/ui/OnboardingHeader';
import { UserData } from '../../../shared/types/user';
import { useMasterStore } from '../../../store/useMasterStore';
import { MasterItem } from '../../../services/api/master';
import { useTheme } from '../../../shared/hooks/useTheme';
import { font, radius } from '../../../shared/theme/theme';
import OptionRow from './OptionRow';

interface StepLookingForProps {
  userData: UserData;
  onNext: (data: Partial<UserData>) => void;
}

export default function StepLookingFor({ userData, onNext }: StepLookingForProps) {
  const { colors } = useTheme();
  const [selected, setSelected] = useState<MasterItem | undefined>(userData.relationshipType);

  const { relationshipTypes } = useMasterStore();

  const handleSubmit = () => {
    if (selected) {
      onNext({ relationshipType: selected });
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <OnboardingHeader
          title="What are you looking for?"
          subtitle="Choose one that best describes you"
        />

        <View style={styles.options} accessibilityRole="radiogroup" accessibilityLabel="Looking for">
          {relationshipTypes.map((option: MasterItem) => (
            <OptionRow
              key={option.id}
              role="radio"
              emoji={option.icon}
              label={option.name}
              selected={selected?.id === option.id}
              onPress={() => setSelected(option)}
            />
          ))}
        </View>

        <View style={[styles.infoCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.infoText, { color: colors.textSecondary }]}>
            <Text style={[styles.infoStrong, { color: colors.text }]}>Note:</Text> This will be shown on your profile and help you match with people who want the same things.
          </Text>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Button
          title="Continue"
          onPress={handleSubmit}
          disabled={!selected}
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
