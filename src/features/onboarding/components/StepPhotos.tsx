import React, { useState } from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, ScrollView } from 'react-native';
import { X, Plus, Lightbulb } from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import { Button } from '../../../shared/components/ui/Button';
import { OnboardingHeader } from '../../../shared/components/ui/OnboardingHeader';
import { compressImage } from '../../../shared/utils/imageCompressor';
import { UserData, UserPhoto } from '../../../shared/types/user';
import { useTheme } from '../../../shared/hooks/useTheme';
import { getImageSource } from '../../../shared/utils/image';
import { GlassButton } from '../../../shared/components/ui/Glass';
import { font, glass, radius } from '../../../shared/theme/theme';
import { showAlert } from '../../../shared/alert/showAlert';

interface StepPhotosProps {
  userData: UserData;
  onNext: (data: Partial<UserData>) => void;
}

export default function StepPhotos({ userData, onNext }: StepPhotosProps) {
  const { colors } = useTheme();
  const [photos, setPhotos] = useState<UserPhoto[]>(userData.photos || []);
  const [isUploading, setIsUploading] = useState(false);

  // Upload logic removed to be handled at the final registration step

  const handlePhotoResult = async (result: ImagePicker.ImagePickerResult) => {
    if (!result.canceled && result.assets && result.assets.length > 0) {
      if (photos.length < 6) {
        setIsUploading(true);
        try {
          const compressedUri = await compressImage(result.assets[0].uri);
          setPhotos([...photos, { url: compressedUri, isMain: photos.length === 0 }]);
        } finally {
          setIsUploading(false);
        }
      }
    }
  };

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      showAlert('Permission Denied', 'We need access to your photos to continue.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [4, 5],
      quality: 1, // ImageManipulator will handle the compression
    });
    handlePhotoResult(result);
  };

  const takePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      showAlert('Permission Denied', 'We need camera permission to take pictures.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [4, 5],
      quality: 1,
    });
    handlePhotoResult(result);
  };

  const showPhotoOptions = () => {
    showAlert('Add Photo', 'Choose an option', [
      { text: 'Take Photo', onPress: takePhoto },
      { text: 'Choose from Gallery', onPress: pickImage },
      { text: 'Cancel', style: 'cancel' }
    ]);
  };

  const removePhoto = (index: number) => {
    const newPhotos = photos.filter((_, i) => i !== index);
    if (photos[index].isMain && newPhotos.length > 0) {
      newPhotos[0].isMain = true;
    }
    setPhotos(newPhotos);
  };

  const setMainPhoto = (index: number) => {
    setPhotos(photos.map((p, i) => ({ ...p, isMain: i === index })));
  };

  const handleSubmit = async () => {
    if (photos.length < 2) return;
    onNext({ photos });
  };

  const renderSlot = (index: number) => {
    const photo = photos[index];
    if (!photo) {
      return (
        <TouchableOpacity
          key={index}
          style={[styles.slot, styles.emptySlot, { backgroundColor: colors.surface, borderColor: colors.border }]}
          onPress={showPhotoOptions}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel="Add photo"
        >
          <Plus size={26} color={colors.textSecondary} strokeWidth={2.4} />
        </TouchableOpacity>
      );
    }

    return (
      <View key={index} style={[styles.slot, { backgroundColor: colors.surface2 }]}>
        <Image
          source={getImageSource(photo.url)}
          style={styles.image}
          accessibilityLabel={`Photo ${index + 1}${photo.isMain ? ', main' : ''}`}
        />
        <GlassButton
          size={26}
          style={styles.removeButton}
          onPress={() => removePhoto(index)}
          hitSlop={9}
          accessibilityLabel={`Remove photo ${index + 1}`}
        >
          <X size={13} color={glass.content} strokeWidth={3} />
        </GlassButton>
        {photo.isMain ? (
          <View style={[styles.badge, { backgroundColor: colors.primary }]}>
            <Text style={styles.badgeText}>Main</Text>
          </View>
        ) : (
          <TouchableOpacity
            style={[styles.badge, styles.glassBadge]}
            onPress={() => setMainPhoto(index)}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={`Set photo ${index + 1} as main`}
          >
            <Text style={styles.badgeText}>Set Main</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        <OnboardingHeader
          title="Add Your Photos"
          subtitle="Upload at least 2 photos to continue"
        />

        <View style={styles.grid}>
          {[[0, 1, 2], [3, 4, 5]].map((row) => (
            <View key={row[0]} style={styles.row}>
              {row.map(renderSlot)}
            </View>
          ))}
        </View>

        <View style={[styles.tipsCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Lightbulb size={20} color={colors.amber} style={styles.tipsIcon} />
          <Text style={[styles.tipsText, { color: colors.textSecondary }]}>
            <Text style={[styles.tipsTitle, { color: colors.text }]}>Tips: </Text>
            Use clear, recent photos that show your face. Avoid group photos for your main picture.
          </Text>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Button
          title={isUploading ? 'Uploading...' : `Continue (${photos.length}/2)`}
          onPress={handleSubmit}
          loading={isUploading}
          disabled={photos.length < 2 || isUploading}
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
  grid: {
    gap: 10,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  slot: {
    flex: 1,
    height: 146,
    borderRadius: 18,
    overflow: 'hidden',
  },
  emptySlot: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  removeButton: {
    position: 'absolute',
    top: 7,
    right: 7,
  },
  badge: {
    position: 'absolute',
    left: 7,
    bottom: 7,
    height: 24,
    paddingHorizontal: 9,
    borderRadius: radius.pill,
    justifyContent: 'center',
  },
  glassBadge: {
    backgroundColor: glass.background,
    borderWidth: 1,
    borderColor: glass.border,
  },
  badgeText: {
    ...font('extrabold', 11),
    color: glass.content,
  },
  tipsCard: {
    flexDirection: 'row',
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: radius.section,
    borderWidth: 1,
  },
  tipsIcon: {
    marginTop: 1,
  },
  tipsTitle: {
    ...font('extrabold', 13, 19),
  },
  tipsText: {
    ...font('regular', 13, 19),
    flex: 1,
  },
  footer: {
    paddingTop: 12,
    paddingBottom: 16,
  },
});
