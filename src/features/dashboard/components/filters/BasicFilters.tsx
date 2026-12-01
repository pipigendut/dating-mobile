/** The BASIC section of the search filters: distance and Explorer Mode. */
import React from 'react';
import { View, Text, TouchableOpacity, Switch } from 'react-native';
import { Globe } from 'lucide-react-native';
import Slider from '@react-native-community/slider';
import { useTheme } from '../../../../shared/hooks/useTheme';
import { styles } from '../FilterModal.styles';

interface BasicFiltersProps {
  localFilters: any;
  setLocalFilters: (filters: any) => void;
  hasPassport: boolean;
  onToggleExplorerMode: (val: boolean) => void;
  onOpenMapPicker: () => void;
}

export function BasicFilters({ localFilters, setLocalFilters, hasPassport, onToggleExplorerMode, onOpenMapPicker }: BasicFiltersProps) {
  const { colors } = useTheme();

  return (
    <View style={styles.section}>
      <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>BASIC</Text>
      <View style={[styles.card, { backgroundColor: colors.surface }]}>
        <View style={styles.row}>
          <Text style={[styles.label, { color: colors.text }]}>Distance</Text>
          <Text style={[styles.valueText, { color: colors.text }]}>{localFilters.distance} km</Text>
        </View>
        <Slider
          style={styles.slider}
          minimumValue={1}
          maximumValue={500}
          step={1}
          value={localFilters.distance}
          onValueChange={(val) => setLocalFilters({ ...localFilters, distance: val })}
          minimumTrackTintColor={colors.primary}
          maximumTrackTintColor={colors.border}
          thumbTintColor={colors.primary}
        />

        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        <View style={[styles.row, { paddingVertical: 10 }]}>
          <Text style={[styles.label, { color: colors.text }]}>Show me only within {localFilters.distance} km</Text>
          <Switch
            value={localFilters.showMeOnly}
            onValueChange={(val) => setLocalFilters({ ...localFilters, showMeOnly: val })}
            trackColor={{ false: colors.border, true: colors.primary }}
          />
        </View>

        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        <View style={styles.premiumRow}>
          <View style={styles.premiumLabelContainer}>
            <Globe size={20} color="#3b82f6" />
            <View style={styles.premiumTextContainer}>
              <View style={styles.row}>
                <Text style={[styles.label, { color: colors.text }]}>Explorer Mode</Text>
                {!hasPassport && (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>ULTIMATE</Text>
                  </View>
                )}
              </View>
              <Text style={[styles.explorerDesc, { color: colors.textSecondary }]}>Change your location and discover people from around the world</Text>
              {localFilters.explorerMode && (
                <TouchableOpacity onPress={onOpenMapPicker}>
                  <Text style={[styles.locationLink, { color: colors.primary }]}>
                    {localFilters.selectedLocation ?
                      `${localFilters.selectedLocation.city}${localFilters.selectedLocation.country ? `, ${localFilters.selectedLocation.country}` : ''}` :
                      'Select Location'
                    } {localFilters.latitude && `(${localFilters.latitude.toFixed(2)}, ${localFilters.longitude.toFixed(2)})`} • <Text style={[styles.changeText, { color: colors.primary }]}>Change</Text>
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
          <Switch
            value={localFilters.explorerMode}
            onValueChange={onToggleExplorerMode}
            trackColor={{ false: colors.border, true: colors.primary }}
          />
        </View>
      </View>
    </View>
  );
}
