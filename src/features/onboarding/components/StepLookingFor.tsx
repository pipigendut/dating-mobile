import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { Search, Check } from 'lucide-react-native';
import { Button } from '../../../shared/components/ui/Button';
import { OnboardingHeader } from '../../../shared/components/ui/OnboardingHeader';
import { UserData } from '../../../shared/types/user';
import { useMasterStore } from '../../../store/useMasterStore';
import { MasterItem } from '../../../services/api/master';
import { useTheme } from '../../../shared/hooks/useTheme';
import { font } from '../../../shared/theme/theme';

interface StepLookingForProps {
  userData: UserData;
  onNext: (data: Partial<UserData>) => void;
}

export default function StepLookingFor({ userData, onNext }: StepLookingForProps) {
  const { colors } = useTheme();
  const [selected, setSelected] = useState<MasterItem | undefined>(userData.relationshipType);

  const { relationshipTypes: lookingForOptions } = useMasterStore();

  const handleSubmit = () => {
    if (selected) {
      onNext({ relationshipType: selected });
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <OnboardingHeader 
          Icon={Search}
          title="What are you looking for?"
          subtitle="Choose one that best describes you"
        />

        <View style={styles.optionsContainer}>
          {lookingForOptions.map((option: MasterItem) => (
            <TouchableOpacity
              key={option.id}
              onPress={() => setSelected(option)}
              style={[
                styles.option,
                { backgroundColor: colors.surface, borderColor: colors.border },
                selected?.id === option.id && { borderColor: colors.primary, backgroundColor: colors.primarySoft }
              ]}
            >
              <View style={styles.optionContent}>
                <Text style={styles.optionEmoji}>{option.icon}</Text>
                <Text style={[
                  styles.optionLabel,
                  { color: colors.textSecondary },
                  selected?.id === option.id && { color: colors.text }
                ]}>
                  {option.name}
                </Text>
              </View>
              {selected?.id === option.id && (
                <View style={[styles.checkCircle, { backgroundColor: colors.primary }]}>
                  <Check size={16} color={colors.white} strokeWidth={3} />
                </View>
              )}
            </TouchableOpacity>
          ))}
        </View>

        <View style={[styles.infoBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.infoText, { color: colors.textSecondary }]}>
            <Text style={[styles.infoStrong, { color: colors.text }]}>Note:</Text> This will be shown on your profile and help you match with people who want the same things.
          </Text>
        </View>
      </ScrollView>

      <Button
        title="Continue"
        onPress={handleSubmit}
        disabled={!selected}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'space-between',
  },
  optionsContainer: {
    gap: 12,
    marginBottom: 20,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 18,
    borderRadius: 16,
    borderWidth: 2,
  },
  optionContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 15,
  },
  optionEmoji: {
    fontSize: 28,
  },
  optionLabel: {
    ...font('semibold', 16),
  },
  checkCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  infoBox: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 20,
  },
  infoStrong: {
    ...font('bold', 13, 18),
  },
  infoText: {
    ...font('regular', 13, 18),
  },
});
