import React from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, FlatList, Image, ActivityIndicator } from 'react-native';
import { ChevronLeft, ShieldOff } from 'lucide-react-native';

import { ScreenLayout } from '../../../shared/components/layout/ScreenLayout';
import { useTheme } from '../../../shared/hooks/useTheme';
import { getImageSource } from '../../../shared/utils/image';
import { DEFAULT_IMAGES } from '../../../shared/constants/images';
import { BlockedEntry, useBlockedList, useUnblock } from '../../../services/api/block';
import { showAlert } from '../../../shared/alert/showAlert';

interface BlockedUsersModalProps {
  isOpen: boolean;
  onClose: () => void;
}

/** Name and photo of a blocked user or group. */
function describe(entry: BlockedEntry): { name: string; photo?: string; isGroup: boolean } {
  const { entity } = entry;
  if (entity.type === 'group') {
    return { name: entity.group?.name || 'Group', photo: entity.group?.main_photos?.[0], isGroup: true };
  }
  return { name: entity.user?.full_name || 'User', photo: entity.user?.main_photo, isGroup: false };
}

export function BlockedUsersModal({ isOpen, onClose }: BlockedUsersModalProps) {
  const { colors, isDark } = useTheme();
  const { data: blocked, isLoading, isError, refetch } = useBlockedList(isOpen);
  const unblock = useUnblock();
  const divider = isDark ? '#2e2e2e' : '#f3f4f6';

  const confirmUnblock = (entry: BlockedEntry) => {
    const { name, isGroup } = describe(entry);
    showAlert(
      isGroup ? 'Unblock Group' : 'Unblock User',
      `${name} will be able to see you again, and a chat you had is unlocked.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Unblock',
          onPress: () =>
            unblock.mutate(entry.entity.id, {
              onError: () => showAlert('Error', 'Failed to unblock. Please try again later.'),
            }),
        },
      ]
    );
  };

  const renderItem = ({ item }: { item: BlockedEntry }) => {
    const { name, photo, isGroup } = describe(item);
    const working = unblock.isPending && unblock.variables === item.entity.id;
    return (
      <View style={[styles.item, { borderBottomColor: divider }]}>
        <Image source={getImageSource(photo, DEFAULT_IMAGES.USER_AVATAR)} style={styles.avatar} />
        <View style={styles.itemText}>
          <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>{name}</Text>
          <Text style={[styles.meta, { color: colors.textSecondary }]}>{isGroup ? 'Group' : 'Person'}</Text>
        </View>
        <TouchableOpacity
          style={[styles.unblockButton, { borderColor: colors.border }]}
          onPress={() => confirmUnblock(item)}
          disabled={working}
        >
          {working
            ? <ActivityIndicator size="small" color={colors.primary} />
            : <Text style={[styles.unblockText, { color: colors.text }]}>Unblock</Text>}
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <Modal visible={isOpen} animationType="slide" transparent onRequestClose={onClose}>
      {/* Full screen: clear of the notch or status bar and the home bar, on any phone. */}
      <ScreenLayout>
        <View style={[styles.header, { borderBottomColor: divider }]}>
          <TouchableOpacity onPress={onClose} style={styles.backButton}>
            <ChevronLeft size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.text }]}>Blocked</Text>
          <View style={{ width: 40 }} />
        </View>

        {isLoading ? (
          <ActivityIndicator style={styles.center} color={colors.primary} />
        ) : isError ? (
          <View style={styles.center}>
            <Text style={{ color: colors.textSecondary }}>Could not load the list.</Text>
            <TouchableOpacity onPress={() => refetch()} style={{ marginTop: 12 }}>
              <Text style={{ color: colors.primary, fontWeight: '700' }}>Try again</Text>
            </TouchableOpacity>
          </View>
        ) : !blocked?.length ? (
          <View style={styles.center}>
            <ShieldOff size={40} color={colors.textSecondary} />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>Nobody blocked</Text>
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              People and groups you block from a chat appear here.
            </Text>
          </View>
        ) : (
          <FlatList
            data={blocked}
            keyExtractor={(item) => item.entity.id}
            renderItem={renderItem}
            contentContainerStyle={styles.list}
          />
        )}
      </ScreenLayout>
    </Modal>
  );
}

const styles = StyleSheet.create({
  header: {
    height: 60,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    borderBottomWidth: 1,
  },
  backButton: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '700' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 },
  emptyTitle: { fontSize: 16, fontWeight: '700', marginTop: 12 },
  emptyText: { fontSize: 14, textAlign: 'center', marginTop: 6 },
  list: { paddingHorizontal: 20, paddingVertical: 8 },
  item: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1 },
  avatar: { width: 48, height: 48, borderRadius: 24 },
  itemText: { flex: 1, marginLeft: 12 },
  name: { fontSize: 16, fontWeight: '600' },
  meta: { fontSize: 13, marginTop: 2 },
  unblockButton: {
    minWidth: 84,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  unblockText: { fontSize: 14, fontWeight: '600' },
});
