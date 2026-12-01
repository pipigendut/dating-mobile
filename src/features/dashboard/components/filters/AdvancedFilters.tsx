/** The ADVANCED FILTERS section of the search filters: height, looking for, interests. */
import React from 'react';
import { View, Text, TouchableOpacity, Dimensions } from 'react-native';
import MultiSlider from '@ptomasroos/react-native-multi-slider';
import { useTheme } from '../../../../shared/hooks/useTheme';
import { MasterItem } from '../../../../services/api/master';
import { HEIGHT_MAX, HEIGHT_MIN, rangeLabel } from '../../filters';
import { styles } from '../FilterModal.styles';

const { width } = Dimensions.get('window');

interface AdvancedFiltersProps {
  localFilters: any;
  setLocalFilters: (filters: any) => void;
  lookingForOptions: MasterItem[];
  interestOptions: MasterItem[];
  onToggleItem: (field: string, item: string) => void;
}

export function AdvancedFilters({ localFilters, setLocalFilters, lookingForOptions, interestOptions, onToggleItem }: AdvancedFiltersProps) {
  const { colors, isDark } = useTheme();

  return (
    <View style={styles.section}>
      <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>ADVANCED FILTERS</Text>

      <View style={[styles.card, { backgroundColor: colors.surface }]}>
        {/* Height Range */}
        <View style={styles.row}>
          <Text style={[styles.label, { color: colors.text }]}>Height</Text>
          <Text style={[styles.valueText, { color: colors.text }]}>{rangeLabel(localFilters.heightRange, HEIGHT_MIN, HEIGHT_MAX, ' cm')}</Text>
        </View>
        <View style={styles.multiSliderContainer}>
          <MultiSlider
            values={[localFilters.heightRange[0], localFilters.heightRange[1]]}
            sliderLength={width - 100}
            onValuesChange={(values) => setLocalFilters({ ...localFilters, heightRange: values })}
            min={HEIGHT_MIN}
            max={HEIGHT_MAX}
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

        {/* Looking For */}
        <View style={styles.advancedSubSection}>
          <Text style={[styles.label, { color: colors.text }]}>Looking for</Text>
          <View style={styles.chipContainer}>
            {lookingForOptions.map((opt) => (
              <TouchableOpacity
                key={opt.id}
                onPress={() => onToggleItem('lookingFor', opt.id)}
                style={[
                  styles.chip,
                  { backgroundColor: colors.background, borderColor: colors.border },
                  localFilters.lookingFor?.includes(opt.id) && { borderColor: colors.primary, backgroundColor: isDark ? 'rgba(239, 68, 68, 0.1)' : '#fef2f2' }
                ]}
              >
                <Text style={[
                  styles.chipText,
                  { color: colors.textSecondary },
                  localFilters.lookingFor?.includes(opt.id) && { color: colors.primary }
                ]}>
                  {opt.name}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        {/* Interests */}
        <View style={styles.advancedSubSection}>
          <Text style={[styles.label, { color: colors.text }]}>Interests</Text>
          <View style={styles.chipContainer}>
            {interestOptions.map((opt) => (
              <TouchableOpacity
                key={opt.id}
                onPress={() => onToggleItem('interests', opt.id)}
                style={[
                  styles.chip,
                  { backgroundColor: colors.background, borderColor: colors.border },
                  localFilters.interests?.includes(opt.id) && { borderColor: colors.primary, backgroundColor: isDark ? 'rgba(239, 68, 68, 0.1)' : '#fef2f2' }
                ]}
              >
                {opt.icon && <Text style={styles.chipEmoji}>{opt.icon} </Text>}
                <Text style={[
                  styles.chipText,
                  { color: colors.textSecondary },
                  localFilters.interests?.includes(opt.id) && { color: colors.primary }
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
