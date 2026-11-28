import React, { useState } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Button } from '../../../shared/components/ui/Button';
import { OnboardingHeader } from '../../../shared/components/ui/OnboardingHeader';
import { UserData } from '../../../shared/types/user';
import { useMasterStore } from '../../../store/useMasterStore';
import { MasterItem } from '../../../services/api/master';
import { useTheme } from '../../../shared/hooks/useTheme';
import SelectChip from './SelectChip';

interface StepLanguageProps {
  userData: UserData;
  onNext: (data: Partial<UserData>) => void;
}

export default function StepLanguage({ userData, onNext }: StepLanguageProps) {
  const { colors } = useTheme();
  const [selected, setSelected] = useState<MasterItem[]>(userData.languages || []);

  const { languages } = useMasterStore();

  const toggle = (lang: MasterItem) => {
    setSelected(current =>
      current.some(l => l.id === lang.id)
        ? current.filter(l => l.id !== lang.id)
        : [...current, lang]
    );
  };

  const handleSubmit = () => {
    if (selected.length > 0) {
      onNext({ languages: selected });
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <OnboardingHeader
          title="Select your language"
          subtitle="Pick the languages you speak"
        />

        <View style={styles.chips} accessibilityLabel="Languages">
          {languages.map((lang: MasterItem) => (
            <SelectChip
              key={lang.id}
              emoji={lang.icon}
              label={lang.name}
              selected={selected.some(l => l.id === lang.id)}
              onPress={() => toggle(lang)}
            />
          ))}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Button
          title="Continue"
          onPress={handleSubmit}
          disabled={selected.length === 0}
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
  footer: {
    paddingTop: 12,
    paddingBottom: 16,
  },
});
