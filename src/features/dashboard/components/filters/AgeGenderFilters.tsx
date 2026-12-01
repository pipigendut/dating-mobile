/** The AGE & GENDER section of the search filters. */
import React from 'react';
import { View, Text, TouchableOpacity, Dimensions } from 'react-native';
import MultiSlider from '@ptomasroos/react-native-multi-slider';
import { useTheme } from '../../../../shared/hooks/useTheme';
import { MasterItem } from '../../../../services/api/master';
import { AGE_MAX, AGE_MIN, rangeLabel } from '../../filters';
import { styles } from '../FilterModal.styles';

const { width } = Dimensions.get('window');

interface AgeGenderFiltersProps {
  localFilters: any;
  setLocalFilters: (filters: any) => void;
  genders: MasterItem[];
  onToggleGender: (gender: string) => void;
}

export function AgeGenderFilters({ localFilters, setLocalFilters, genders, onToggleGender }: AgeGenderFiltersProps) {
  const { colors } = useTheme();

  return (
    <View style={styles.section}>
      <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>AGE & GENDER</Text>
      <View style={[styles.card, { backgroundColor: colors.surface }]}>
        <View style={styles.row}>
          <Text style={[styles.label, { color: colors.text }]}>Age range</Text>
          <Text style={[styles.valueText, { color: colors.text }]}>{rangeLabel(localFilters.ageRange, AGE_MIN, AGE_MAX)}</Text>
        </View>
        <View style={styles.multiSliderContainer}>
          <MultiSlider
            values={[localFilters.ageRange[0], localFilters.ageRange[1]]}
            sliderLength={width - 100}
            onValuesChange={(values) => setLocalFilters({ ...localFilters, ageRange: values })}
            min={AGE_MIN}
            max={AGE_MAX}
            step={1}
            allowOverlap={false}
            snapped
            selectedStyle={{ backgroundColor: colors.primary }}
            unselectedStyle={{ backgroundColor: colors.border }}
            trackStyle={{ height: 4 }}
            markerStyle={{ backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border, height: 24, width: 24, borderRadius: 12 }}
          />
        </View>

        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        <View style={styles.genderSection}>
          <Text style={[styles.label, { color: colors.text }]}>Gender</Text>
          <View style={styles.genderGrid}>
            {genders.map((opt) => (
              <TouchableOpacity
                key={opt.id}
                onPress={() => onToggleGender(opt.id)}
                style={[
                  styles.genderBtn,
                  { backgroundColor: colors.background, borderColor: colors.border },
                  localFilters.gender.includes(opt.id) && { backgroundColor: colors.primary, borderColor: colors.primary }
                ]}
              >
                <Text style={styles.genderEmoji}>{opt.icon || '👤'}</Text>
                <Text style={[
                  styles.genderLabel,
                  { color: colors.text },
                  localFilters.gender.includes(opt.id) && styles.activeGenderLabel
                ]}>
                  {opt.name}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </View>
    </View>
  );
}
