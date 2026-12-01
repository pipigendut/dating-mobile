/** Placeholder row shown while the chat list first loads. */
import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Colors, radius } from '../../../shared/theme/theme';

export const ChatSkeleton = ({ colors }: { colors: Colors }) => (
  <View style={styles.skeletonItem}>
    <View style={[styles.skeletonAvatar, { backgroundColor: colors.surface }]} />
    <View style={styles.skeletonInfo}>
      <View style={styles.skeletonNameRow}>
        <View style={[styles.skeletonName, { backgroundColor: colors.surface }]} />
        <View style={[styles.skeletonTime, { backgroundColor: colors.surface }]} />
      </View>
      <View style={[styles.skeletonMessage, { backgroundColor: colors.surface, opacity: 0.5 }]} />
    </View>
  </View>
);

const styles = StyleSheet.create({
  skeletonItem: {
    flexDirection: 'row',
    paddingVertical: 10,
    alignItems: 'center',
  },
  skeletonAvatar: {
    width: 56,
    height: 56,
    borderRadius: radius.pill,
  },
  skeletonInfo: {
    flex: 1,
    marginLeft: 14,
    justifyContent: 'center',
  },
  skeletonNameRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  skeletonName: {
    width: 120,
    height: 16,
    borderRadius: 6,
  },
  skeletonTime: {
    width: 36,
    height: 12,
    borderRadius: 6,
  },
  skeletonMessage: {
    width: '80%',
    height: 14,
    borderRadius: 6,
  },
});
