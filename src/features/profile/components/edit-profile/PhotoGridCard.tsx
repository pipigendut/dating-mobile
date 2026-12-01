/** Edit Profile photos card: the photo grid with main-photo badge, remove buttons and the add tile. */
import React, { useState } from 'react';
import { View, Text, Image, TouchableOpacity } from 'react-native';
import { Camera, X, Star } from 'lucide-react-native';

import { UserPhoto } from '../../../../shared/types/user';
import { GlassButton } from '../../../../shared/components/ui/Glass';
import { useTheme } from '../../../../shared/hooks/useTheme';
import { getImageSource } from '../../../../shared/utils/image';
import { glass } from '../../../../shared/theme/theme';
import { styles as screenStyles } from '../../screens/EditProfileScreen.styles';
import { PHOTO_GAP, styles } from './PhotoGridCard.styles';

interface PhotoGridCardProps {
  photos: UserPhoto[];
  mainPhotoIndex: number;
  onSetMain: (index: number) => void;
  onRemove: (index: number) => void;
  onAdd: () => void;
}

export function PhotoGridCard({ photos, mainPhotoIndex, onSetMain, onRemove, onAdd }: PhotoGridCardProps) {
  const { colors } = useTheme();
  const [gridWidth, setGridWidth] = useState(0);
  const photoSize = gridWidth > 0 ? (gridWidth - PHOTO_GAP * 2) / 3 : 0;

  return (
    <View style={[screenStyles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.titleBlock}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Photos</Text>
        <Text style={[styles.sectionSubtitle, { color: colors.textSecondary }]}>Add at least 2 photos. Tap to set main.</Text>
      </View>
      <View style={styles.photoGrid} onLayout={(e) => setGridWidth(e.nativeEvent.layout.width)}>
        {photoSize > 0 && photos.map((photo, index) => {
          const isMain = mainPhotoIndex === index;
          return (
            <TouchableOpacity
              key={index}
              style={[styles.photoBox, { width: photoSize, backgroundColor: colors.surface2 }]}
              onPress={() => onSetMain(index)}
              accessibilityRole="button"
              accessibilityLabel={isMain ? `Photo ${index + 1}, main` : `Photo ${index + 1}, tap to set as main`}
              accessibilityState={{ selected: isMain }}
            >
              <Image source={getImageSource(photo.url)} style={styles.image} />
              {isMain && (
                <>
                  <View pointerEvents="none" style={[styles.mainOutline, { borderColor: colors.primary }]} />
                  <View style={[styles.mainBadge, { backgroundColor: colors.primary }]}>
                    <Star size={11} color={colors.white} fill={colors.white} />
                    <Text style={[styles.mainBadgeText, { color: colors.white }]}>Main</Text>
                  </View>
                </>
              )}
              <GlassButton
                size={26}
                style={styles.removeBtn}
                hitSlop={9}
                onPress={() => onRemove(index)}
                accessibilityLabel={`Remove photo ${index + 1}`}
              >
                <X size={13} color={glass.content} strokeWidth={3} />
              </GlassButton>
            </TouchableOpacity>
          );
        })}
        {photoSize > 0 && photos.length < 6 && (
          <TouchableOpacity
            style={[
              styles.photoBox,
              styles.addPhotoBox,
              { width: photoSize, borderColor: colors.textSecondary + '55', backgroundColor: colors.background },
            ]}
            onPress={onAdd}
            accessibilityRole="button"
            accessibilityLabel="Add photo"
          >
            <Camera size={24} color={colors.textSecondary} />
            <Text style={[styles.addPhotoText, { color: colors.textSecondary }]}>Add Photo</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}
