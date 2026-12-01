/** Top of the chat list: the Likes card and new matches in a horizontal row, then the Messages label. */
import React from 'react';
import { View, Text, StyleSheet, FlatList, Image, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Conversation } from '../../../services/api/chat';
import { Colors } from '../../../shared/theme/theme';
import { DEFAULT_IMAGES } from '../../../shared/constants/images';
import { getImageSource } from '../../../shared/utils/image';
import GroupGridPhoto from '../../dashboard/components/GroupLikeGrid';
import { styles } from './NewMatchesSection.styles';

const CARD_SHADE = ['rgba(0,0,0,0)', 'rgba(0,0,0,0.4)', 'rgba(0,0,0,0.88)'] as const;

interface Props {
  colors: Colors;
  newMatches: Conversation[];
  likesSummary: { count: number; last_photo: string } | null;
  hasMoreMatches: boolean;
  isLoading: boolean;
  fetchNewMatches: () => void;
}

export function NewMatchesSection({ colors, newMatches, likesSummary, hasMoreMatches, isLoading, fetchNewMatches }: Props) {
  const navigation = useNavigation<any>();

  const renderNewMatch = ({ item }: { item: Conversation }) => {
    const title = item.title;
    const avatarUrl = item.avatar_url;
    const firstName = title.split(' ')[0];

    return (
      <TouchableOpacity
        style={[styles.matchCard, { backgroundColor: colors.surface2 }]}
        accessibilityRole="button"
        accessibilityLabel={`New match: ${title}`}
        onPress={() => navigation.navigate('ChatDetail', {
          conversationId: item.id,
          participantName: title,
          participantPhoto: avatarUrl,
          participantId: item.entity?.id,
          swiperEntityId: item.swiper_entity_id,
          type: item.type,
          avatarUrls: item.avatar_urls
        })}
      >
        {item.type === 'group' && item.avatar_urls && item.avatar_urls.length > 0 ? (
          <GroupGridPhoto photos={item.avatar_urls} style={StyleSheet.absoluteFill} />
        ) : (
          <Image
            source={getImageSource(avatarUrl, DEFAULT_IMAGES.USER_AVATAR)}
            style={StyleSheet.absoluteFill}
          />
        )}
        <LinearGradient colors={CARD_SHADE} locations={[0, 0.32, 1]} style={styles.matchShade} pointerEvents="none" />
        <Text style={styles.matchName} numberOfLines={1}>{firstName}</Text>
      </TouchableOpacity>
    );
  };

  return (
    <View>
      <Text style={[styles.sectionLabel, styles.matchesLabel, { color: colors.textSecondary }]}>New matches</Text>

      <FlatList
        horizontal
        showsHorizontalScrollIndicator={false}
        data={newMatches}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.matchList}
        renderItem={renderNewMatch}
        ListHeaderComponent={() => (
          <TouchableOpacity
            style={[styles.matchCard, styles.likesCard, { backgroundColor: colors.surface, borderColor: colors.amber + '99' }]}
            accessibilityRole="button"
            accessibilityLabel={`Likes, ${likesSummary?.count || 0}`}
            onPress={() => navigation.navigate('Likes')}
          >
            {likesSummary?.last_photo && (
              <Image
                source={getImageSource(likesSummary.last_photo)}
                style={[StyleSheet.absoluteFill, styles.likesPhoto]}
                blurRadius={70}
              />
            )}
            <Text style={[styles.likesCount, { color: colors.amber }]}>{likesSummary?.count || 0}</Text>
            <Text style={[styles.likesLabel, { color: colors.text }]}>Likes</Text>
          </TouchableOpacity>
        )}
        onEndReached={() => {
          if (hasMoreMatches && !isLoading) {
            fetchNewMatches();
          }
        }}
        onEndReachedThreshold={0.5}
      />

      <Text style={[styles.sectionLabel, styles.messagesLabel, { color: colors.textSecondary }]}>Messages</Text>
    </View>
  );
}
