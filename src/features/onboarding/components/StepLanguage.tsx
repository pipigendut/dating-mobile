import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { Globe, Check } from 'lucide-react-native';
import { Button } from '../../../shared/components/ui/Button';
import { OnboardingHeader } from '../../../shared/components/ui/OnboardingHeader';
import { UserData } from '../../../shared/types/user';
import { useMasterStore } from '../../../store/useMasterStore';
import { MasterItem } from '../../../services/api/master';
import { useTheme } from '../../../shared/hooks/useTheme';
import { font } from '../../../shared/theme/theme';

interface StepLanguageProps {
  userData: UserData;
  onNext: (data: Partial<UserData>) => void;
  isSubmitting?: boolean;
}

export default function StepLanguage({ userData, onNext, isSubmitting }: StepLanguageProps) {
  const { colors } = useTheme();
  const [language, setLanguage] = useState<MasterItem | undefined>(userData.languages?.[0]);

  const { languages } = useMasterStore();

  const handleSubmit = () => {
    if (language) {
      onNext({ languages: [language] });
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <OnboardingHeader 
          Icon={Globe}
          title="Select your language"
          subtitle="Your preferred language on Swipee"
        />

        <View style={styles.optionsContainer}>
          {languages.map((lang: MasterItem) => (
            <TouchableOpacity
              key={lang.id}
              onPress={() => setLanguage(lang)}
              style={[
                styles.option,
                { backgroundColor: colors.surface, borderColor: colors.border },
                language?.id === lang.id && { borderColor: colors.primary, backgroundColor: colors.primarySoft }
              ]}
            >
              <View style={styles.optionContent}>
                <Text style={styles.optionEmoji}>{lang.icon}</Text>
                <Text style={[
                  styles.optionLabel,
                  { color: colors.textSecondary },
                  language?.id === lang.id && { color: colors.text }
                ]}>
                  {lang.name}
                </Text>
              </View>
              {language?.id === lang.id && (
                <View style={[styles.checkCircle, { backgroundColor: colors.primary }]}>
                  <Check size={16} color={colors.white} strokeWidth={3} />
                </View>
              )}
            </TouchableOpacity>
          ))}
        </View>

        {/* Info box removed as this is no longer the final step */}
      </ScrollView>

      <Button
        title="Continue"
        onPress={handleSubmit}
        disabled={!language}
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
    padding: 16,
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
  infoText: {
    ...font('regular', 13),
    textAlign: 'center',
  },
});
