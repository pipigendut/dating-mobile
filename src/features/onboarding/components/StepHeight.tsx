import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { Ruler } from 'lucide-react-native';
import Slider from '@react-native-community/slider';
import { Button } from '../../../shared/components/ui/Button';
import { OnboardingHeader } from '../../../shared/components/ui/OnboardingHeader';
import { UserData } from '../../../shared/types/user';
import { useTheme } from '../../../shared/hooks/useTheme';
import { font, radius } from '../../../shared/theme/theme';

interface StepHeightProps {
  userData: UserData;
  onNext: (data: Partial<UserData>) => void;
}

const MIN_CM = 140;
const MAX_CM = 220;

const toFeet = (cm: number) => {
  const totalInches = Math.round(cm / 2.54);
  return `${Math.floor(totalInches / 12)}'${totalInches % 12}"`;
};

export default function StepHeight({ userData, onNext }: StepHeightProps) {
  const { colors } = useTheme();
  const [heightCm, setHeightCm] = useState(userData.heightCm || 170);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <OnboardingHeader
          Icon={Ruler}
          title="How tall are you?"
          subtitle="This helps us show you better matches"
        />

        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.valueRow}>
            <Text style={[styles.value, { color: colors.primaryText }]}>{heightCm}</Text>
            <Text style={[styles.unit, { color: colors.textSecondary }]}>cm</Text>
          </View>
          <Text style={[styles.feet, { color: colors.textSecondary }]}>{toFeet(heightCm)}</Text>

          <Slider
            style={styles.slider}
            minimumValue={MIN_CM}
            maximumValue={MAX_CM}
            step={1}
            value={heightCm}
            onValueChange={setHeightCm}
            minimumTrackTintColor={colors.primary}
            maximumTrackTintColor={colors.surface2}
            thumbTintColor={colors.primary}
            accessibilityLabel="Height"
            accessibilityValue={{ min: MIN_CM, max: MAX_CM, now: heightCm, text: `${heightCm} cm` }}
          />
          <View style={styles.rangeLabels}>
            <Text style={[styles.rangeText, { color: colors.textSecondary }]}>{MIN_CM} cm</Text>
            <Text style={[styles.rangeText, { color: colors.textSecondary }]}>{MAX_CM} cm</Text>
          </View>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Button title="Continue" onPress={() => onNext({ heightCm })} />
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
  card: {
    alignItems: 'center',
    paddingTop: 28,
    paddingBottom: 22,
    paddingHorizontal: 20,
    borderRadius: radius.section,
    borderWidth: 1,
  },
  valueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  value: {
    ...font('extrabold', 64, 70),
    letterSpacing: -1.5,
  },
  unit: {
    ...font('bold', 22),
  },
  feet: {
    ...font('semibold', 15),
    marginTop: 4,
    marginBottom: 18,
  },
  slider: {
    width: '100%',
    height: 44,
  },
  rangeLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignSelf: 'stretch',
  },
  rangeText: {
    ...font('semibold', 12),
  },
  footer: {
    paddingTop: 12,
    paddingBottom: 16,
  },
});
