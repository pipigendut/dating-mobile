import React, { useState, useEffect } from 'react';
import { View, Text, Modal, ScrollView, TouchableOpacity } from 'react-native';
import { X } from 'lucide-react-native';
import { Button } from '../../../shared/components/ui/Button';
import { useMasterStore } from '../../../store/useMasterStore';
import LocationSearchModal from './LocationSearchModal';
import MapLocationPicker from './MapLocationPicker';
import { useTheme } from '../../../shared/hooks/useTheme';
import { useSubscriptionStatus } from '../../../services/api/monetization';
import { DEFAULT_FILTERS } from '../filters';
import { BasicFilters } from './filters/BasicFilters';
import { AgeGenderFilters } from './filters/AgeGenderFilters';
import { AdvancedFilters } from './filters/AdvancedFilters';
import { styles } from './FilterModal.styles';

interface FilterModalProps {
  isOpen: boolean;
  onClose: () => void;
  filters: any;
  onApply: (filters: any) => void;
  onOpenSubscription: (plan: 'plus' | 'premium' | 'ultimate') => void;
}

export default function FilterModal({
  isOpen,
  onClose,
  filters,
  onApply,
  onOpenSubscription,
}: FilterModalProps) {
  const { relationshipTypes: relationshipTypeOptions, interests: masterInterests, fetchMasterData, isLoaded: isMasterLoaded, genders } = useMasterStore();
  const { colors } = useTheme();
  // Explorer Mode is the passport_mode plan feature, whichever plan has it.
  const { data: subscription } = useSubscriptionStatus();
  const hasPassport = !!subscription?.features?.passport_mode;
  const [localFilters, setLocalFilters] = useState(filters);
  const [isLocationSearchOpen, setIsLocationSearchOpen] = useState(false);
  const [isMapPickerOpen, setIsMapPickerOpen] = useState(false);

  useEffect(() => {
    if (!isMasterLoaded) {
      fetchMasterData();
    }
  }, [isMasterLoaded]);

  // Sync localFilters with filters prop when it changes
  useEffect(() => {
    setLocalFilters(filters);
  }, [filters]);

  const handleReset = () => {
    setLocalFilters(DEFAULT_FILTERS);
  };

  const handleApply = () => {
    onApply(localFilters);
    onClose();
  };

  const handleToggleExplorerMode = (val: boolean) => {
    if (val) {
      if (!hasPassport) {
        onOpenSubscription('ultimate');
        return;
      }
      setIsMapPickerOpen(true);
    } else {
      setLocalFilters({
        ...localFilters,
        explorerMode: false,
        latitude: undefined,
        longitude: undefined,
      });
    }
  };

  const toggleGender = (gender: string) => {
    const current = localFilters.gender || [];
    if (current.includes(gender)) {
      setLocalFilters({ ...localFilters, gender: current.filter((g: string) => g !== gender) });
    } else {
      setLocalFilters({ ...localFilters, gender: [...current, gender] });
    }
  };

  const toggleFilterItem = (field: string, item: string) => {
    const current = localFilters[field] || [];
    if (current.includes(item)) {
      setLocalFilters({ ...localFilters, [field]: current.filter((i: string) => i !== item) });
    } else {
      setLocalFilters({ ...localFilters, [field]: [...current, item] });
    }
  };

  const lookingForOptions = relationshipTypeOptions;
  const interestOptions = masterInterests;

  return (
    <Modal
      visible={isOpen}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: colors.background }]}>
          <View style={[styles.header, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
            <Text style={[styles.title, { color: colors.text }]}>Search filters</Text>
            <TouchableOpacity
              onPress={onClose}
              style={[styles.close, { backgroundColor: colors.surface2 }]}
              accessibilityRole="button"
              accessibilityLabel="Close filters"
              hitSlop={8}
            >
              <X size={20} color={colors.text} strokeWidth={2.6} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
            {/* Basic Section */}
            <BasicFilters
              localFilters={localFilters}
              setLocalFilters={setLocalFilters}
              hasPassport={hasPassport}
              onToggleExplorerMode={handleToggleExplorerMode}
              onOpenMapPicker={() => setIsMapPickerOpen(true)}
            />

            {/* Age & Gender */}
            <AgeGenderFilters
              localFilters={localFilters}
              setLocalFilters={setLocalFilters}
              genders={genders}
              onToggleGender={toggleGender}
            />

            {/* Advanced Filters */}
            <AdvancedFilters
              localFilters={localFilters}
              setLocalFilters={setLocalFilters}
              lookingForOptions={lookingForOptions}
              interestOptions={interestOptions}
              onToggleItem={toggleFilterItem}
            />
          </ScrollView>

          {/* Apply takes 70% of the row, Reset the rest. */}
          <View style={[styles.footer, { borderTopColor: colors.border }]}>
            <Button title="Apply Filters" onPress={handleApply} style={styles.apply} />
            <Button title="Reset" variant="outline" onPress={handleReset} style={styles.reset} />
          </View>

          <LocationSearchModal
            isOpen={isLocationSearchOpen}
            onClose={() => setIsLocationSearchOpen(false)}
            onSelectLocation={(location) => {
              setLocalFilters({
                ...localFilters,
                explorerMode: true,
                selectedLocation: { city: location.city, country: location.country },
                latitude: location.coords ? parseFloat(location.coords.lat) : undefined,
                longitude: location.coords ? parseFloat(location.coords.lng) : undefined,
              });
            }}
            currentLocation={localFilters.selectedLocation}
          />

          <MapLocationPicker
            isOpen={isMapPickerOpen}
            onClose={() => setIsMapPickerOpen(false)}
            initialLocation={{
              latitude: localFilters.latitude,
              longitude: localFilters.longitude,
              city: localFilters.selectedLocation?.city,
              country: localFilters.selectedLocation?.country,
            }}
            onSelectLocation={(location) => {
              setLocalFilters({
                ...localFilters,
                explorerMode: true,
                selectedLocation: { city: location.city, country: location.country },
                latitude: location.latitude,
                longitude: location.longitude,
              });
            }}
          />
        </View>
      </View>
    </Modal>
  );
}
