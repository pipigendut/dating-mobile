import React, { useState } from 'react';
import { User, Calendar, X } from 'lucide-react-native';
import { View, Text, StyleSheet, TextInput, ScrollView, TouchableOpacity, Modal, FlatList, NativeSyntheticEvent, NativeScrollEvent } from 'react-native';
import { Button } from '../../../shared/components/ui/Button';
import { OnboardingHeader } from '../../../shared/components/ui/OnboardingHeader';

import { UserData } from '../../../shared/types/user';
import { useTheme } from '../../../shared/hooks/useTheme';
import { font, radius } from '../../../shared/theme/theme';

interface StepIdentityInfoProps {
  userData: UserData;
  onNext: (data: Partial<UserData>) => void;
}

export default function StepIdentityInfo({ userData, onNext }: StepIdentityInfoProps) {
  const { colors } = useTheme();
  const [fullName, setFullName] = useState(userData.fullName || '');
  const [dateOfBirth, setDateOfBirth] = useState(userData.dateOfBirth || '');
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [nameFocused, setNameFocused] = useState(false);

  // Default picker values
  const initialDate = dateOfBirth ? dateOfBirth.split('/') : ['01', '01', '2000'];
  const [tempDay, setTempDay] = useState(initialDate[0]);
  const [tempMonth, setTempMonth] = useState(initialDate[1]);
  const [tempYear, setTempYear] = useState(initialDate[2]);

  const days = Array.from({ length: 31 }, (_, i) => (i + 1).toString().padStart(2, '0'));
  const months = Array.from({ length: 12 }, (_, i) => (i + 1).toString().padStart(2, '0'));
  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 100 }, (_, i) => (currentYear - i).toString());

  const ITEM_HEIGHT = 45;

  const WheelPicker = ({ 
    data, 
    selectedValue, 
    onValueChange 
  }: { 
    data: string[], 
    selectedValue: string, 
    onValueChange: (val: string) => void 
  }) => {
    // Add empty items for padding
    const paddedData = ['', ...data, ''];
    const initialIndex = data.indexOf(selectedValue);

    const onScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const y = event.nativeEvent.contentOffset.y;
      const index = Math.round(y / ITEM_HEIGHT);
      if (index >= 0 && index < data.length) {
        onValueChange(data[index]);
      }
    };

    return (
      <View style={{ height: ITEM_HEIGHT * 3, width: '100%', overflow: 'hidden' }}>
        <View style={[styles.selectionHighlight, { backgroundColor: colors.surface2 }]} />
        <FlatList
          data={paddedData}
          keyExtractor={(_, i) => i.toString()}
          showsVerticalScrollIndicator={false}
          snapToInterval={ITEM_HEIGHT}
          decelerationRate="fast"
          onMomentumScrollEnd={onScroll}
          initialScrollIndex={initialIndex >= 0 ? initialIndex : 0}
          getItemLayout={(_, index) => ({
            length: ITEM_HEIGHT,
            offset: ITEM_HEIGHT * index,
            index,
          })}
          renderItem={({ item }) => {
            const isSelected = item === selectedValue;
            return (
              <View style={[styles.pickerItem, { height: ITEM_HEIGHT }]}>
                <Text style={[
                  styles.pickerItemText,
                  isSelected ? font('extrabold', 20) : font('medium', 16),
                  { color: isSelected ? colors.text : colors.textSecondary },
                ]}>
                  {item}
                </Text>
              </View>
            );
          }}
        />
      </View>
    );
  };

  const checkAge = (dateStr: string) => {
    if (dateStr.length !== 10) return { isValid: false, isUnderage: false, isFuture: false };
    const [day, month, year] = dateStr.split('/').map(Number);
    const birthDate = new Date(year, month - 1, day);
    const today = new Date();
    
    // Future check
    if (birthDate > today) return { isValid: false, isUnderage: false, isFuture: true };

    // Age check (18+)
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }

    return { 
      isValid: age >= 18, 
      isUnderage: age < 18, 
      isFuture: false 
    };
  };

  const ageStatus = checkAge(dateOfBirth);
  const isValid = fullName.trim().length > 0 && ageStatus.isValid;

  const birthdayInvalid = ageStatus.isFuture || ageStatus.isUnderage;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <OnboardingHeader
          Icon={User}
          title="What's your identity?"
          subtitle="Enter your name and birthday to continue"
        />

        <View style={styles.inputGroup}>
          <Text style={[styles.label, { color: colors.text }]}>Full Name</Text>
          <TextInput
            style={[
              styles.field,
              styles.input,
              { backgroundColor: colors.surface, color: colors.text, borderColor: nameFocused ? colors.primary : colors.border },
            ]}
            placeholder="Enter your name"
            placeholderTextColor={colors.textSecondary}
            value={fullName}
            onChangeText={setFullName}
            onFocus={() => setNameFocused(true)}
            onBlur={() => setNameFocused(false)}
            maxLength={15}
            autoFocus
            accessibilityLabel="Full Name"
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={[styles.label, { color: colors.text }]}>Birthday (DD/MM/YYYY)</Text>
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => setShowDatePicker(true)}
            accessibilityRole="button"
            accessibilityLabel={`Birthday, ${dateOfBirth || 'not selected'}`}
            accessibilityHint="Opens the date picker"
            style={[styles.field, styles.birthdayField, {
              backgroundColor: colors.surface,
              borderColor: birthdayInvalid ? colors.error : colors.border,
            }]}
          >
            <Text style={[styles.birthdayText, { color: dateOfBirth ? colors.text : colors.textSecondary }]}>
              {dateOfBirth || 'Select your birthday'}
            </Text>
            <Calendar size={20} color={colors.textSecondary} />
          </TouchableOpacity>
          {ageStatus.isFuture && (
            <Text style={[styles.errorText, { color: colors.error }]}>Birth date cannot be in the future</Text>
          )}
          {ageStatus.isUnderage && (
            <Text style={[styles.errorText, { color: colors.error }]}>You must be at least 18 years old</Text>
          )}
        </View>

        <Modal
          visible={showDatePicker}
          transparent={true}
          animationType="fade"
          onRequestClose={() => setShowDatePicker(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={styles.modalHeader}>
                <Text style={[styles.modalTitle, { color: colors.text }]} accessibilityRole="header">Select Birthday</Text>
                <TouchableOpacity
                  onPress={() => setShowDatePicker(false)}
                  style={[styles.closeButton, { backgroundColor: colors.surface2 }]}
                  accessibilityRole="button"
                  accessibilityLabel="Close"
                >
                  <X size={20} color={colors.text} strokeWidth={2.6} />
                </TouchableOpacity>
              </View>

              <View style={styles.pickerContainer}>
                <View style={styles.pickerWrapDayMonth}>
                  <WheelPicker
                    data={days}
                    selectedValue={tempDay}
                    onValueChange={setTempDay}
                  />
                </View>
                <View style={styles.pickerWrapDayMonth}>
                  <WheelPicker
                    data={months}
                    selectedValue={tempMonth}
                    onValueChange={setTempMonth}
                  />
                </View>
                <View style={styles.pickerWrapYear}>
                  <WheelPicker
                    data={years}
                    selectedValue={tempYear}
                    onValueChange={setTempYear}
                  />
                </View>
              </View>

              <Button
                title="Confirm"
                onPress={() => {
                  setDateOfBirth(`${tempDay}/${tempMonth}/${tempYear}`);
                  setShowDatePicker(false);
                }}
              />
            </View>
          </View>
        </Modal>
      </ScrollView>

      <View style={styles.footer}>
        <Button
          title="Continue"
          onPress={() => onNext({ fullName, dateOfBirth })}
          disabled={!isValid}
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
  inputGroup: {
    gap: 8,
  },
  label: {
    ...font('bold', 13),
    paddingLeft: 4,
  },
  field: {
    height: 54,
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: 18,
  },
  input: {
    ...font('medium', 15),
  },
  birthdayField: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  birthdayText: {
    ...font('medium', 15),
    flex: 1,
  },
  errorText: {
    ...font('medium', 12),
    paddingLeft: 4,
  },
  footer: {
    paddingTop: 12,
    paddingBottom: 16,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  modalContent: {
    borderRadius: radius.card,
    borderWidth: 1,
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    ...font('extrabold', 20),
  },
  closeButton: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pickerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
    height: 180,
  },
  pickerWrapDayMonth: {
    flex: 1,
  },
  pickerWrapYear: {
    flex: 1.5,
  },
  pickerItem: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  pickerItemText: {
    textAlign: 'center',
  },
  selectionHighlight: {
    position: 'absolute',
    top: 45, // ITEM_HEIGHT
    left: 6,
    right: 6,
    height: 45, // ITEM_HEIGHT
    borderRadius: radius.control,
  },
});
