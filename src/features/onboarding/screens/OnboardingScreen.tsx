import React from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChevronLeft } from 'lucide-react-native';
import { ScreenLayout } from '../../../shared/components/layout/ScreenLayout';
import { useTheme } from '../../../shared/hooks/useTheme';
import { UserData } from '../../../shared/types/user';
import { useOnboardingFlow } from '../hooks/useOnboardingFlow';
import { styles } from './OnboardingScreen.styles';

import StepIdentityInfo from '../components/StepIdentityInfo';
import StepPhotos from '../components/StepPhotos';
import StepGender from '../components/StepGender';
import StepLookingFor from '../components/StepLookingFor';
import StepHeight from '../components/StepHeight';
import StepLanguage from '../components/StepLanguage';
import StepInterests from '../components/StepInterests';
import StepBio from '../components/StepBio';
import StepUse from '../components/StepUse';

interface StepProps {
  userData: UserData;
  onNext: (data: Partial<UserData>) => void;
  isSubmitting?: boolean;
}

// Identity comes before these and is not counted in the progress percentage.
// Bio stays last: its button submits the registration. Location is asked for
// on the Discover tab, where it is needed.
const steps: React.ComponentType<StepProps>[] = [
  StepUse,
  StepPhotos,
  StepGender,
  StepLookingFor,
  StepHeight,
  StepLanguage,
  StepInterests,
  StepBio,
];

export default function OnboardingScreen() {
  const { colors } = useTheme();
  const { userData, currentStepIndex, forceShowIdentity, needsIdentity, loading, isLoaded, progressPercent, handleNext, handleBack } =
    useOnboardingFlow(steps.length);

  if (!isLoaded) {
    return (
      <SafeAreaView style={[styles.container, styles.centered, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </SafeAreaView>
    );
  }

  return (
    <ScreenLayout>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={handleBack}
          style={[styles.backButton, { backgroundColor: colors.surface }]}
          accessibilityRole="button"
          accessibilityLabel="Back"
        >
          <ChevronLeft size={22} color={colors.text} strokeWidth={2.6} />
        </TouchableOpacity>

        <View
          style={[styles.progressTrack, { backgroundColor: colors.surface2 }]}
          accessibilityRole="progressbar"
          accessibilityLabel="Setup progress"
          accessibilityValue={{ min: 0, max: 100, now: progressPercent }}
        >
          <View style={[styles.progressFill, { width: `${progressPercent}%`, backgroundColor: colors.primary }]} />
        </View>
        <Text style={[styles.percentText, { color: colors.textSecondary }]}>{progressPercent}%</Text>
      </View>

      <View style={styles.content}>
        {needsIdentity || forceShowIdentity ? (
          <StepIdentityInfo
            userData={userData}
            onNext={handleNext}
          />
        ) : (
          <React.Fragment>
            {React.createElement(steps[currentStepIndex], {
              userData,
              onNext: handleNext,
              isSubmitting: loading,
            })}
          </React.Fragment>
        )}
      </View>
    </ScreenLayout>
  );
}
