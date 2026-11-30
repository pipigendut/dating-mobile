import React, { useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { ChevronLeft, MessageCircleOff } from 'lucide-react-native';

import { EndedChat, useRecentEndedChats } from '../../../services/api/report';
import { ReportForm } from '../../../shared/components/ReportSheet';
import { DEFAULT_IMAGES } from '../../../shared/constants/images';
import { ScreenLayout } from '../../../shared/components/layout/ScreenLayout';
import { useTheme } from '../../../shared/hooks/useTheme';
import { getImageSource } from '../../../shared/utils/image';

interface RecentChatsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

function daysAgo(iso: string): string {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  return days <= 0 ? 'today' : days === 1 ? 'yesterday' : `${days} days ago`;
}

/**
 * People and groups from chats that ended in the last 30 days (an unmatch, or
 * they deleted their account). Those chats are gone from the app, so this is
 * where they can still be reported; the report includes the chat.
 */
export function RecentChatsModal({ isOpen, onClose }: RecentChatsModalProps) {
  const { colors, isDark } = useTheme();
  const { data, isLoading, isError, refetch } = useRecentEndedChats(isOpen);
  // The report form opens inside this modal: iOS cannot always show a modal
  // on top of another one.
  const [reporting, setReporting] = useState<EndedChat | null>(null);
  const divider = isDark ? '#2e2e2e' : '#f3f4f6';

  const close = () => {
    setReporting(null);
    onClose();
  };

  const renderItem = ({ item }: { item: EndedChat }) => {
    const isGroup = item.type === 'group';
    const meta = [
      isGroup ? 'Group' : null,
      item.account_deleted ? 'Account deleted' : null,
      `Chat ended ${daysAgo(item.ended_at)}`,
    ]
      .filter(Boolean)
      .join(' · ');
    return (
      <View style={[styles.item, { borderBottomColor: divider }]}>
        <Image source={getImageSource(item.photo_url, DEFAULT_IMAGES.USER_AVATAR)} style={styles.avatar} />
        <View style={styles.itemText}>
          <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>
            {item.name || (isGroup ? 'Group' : 'User')}
          </Text>
          <Text style={[styles.meta, { color: colors.textSecondary }]} numberOfLines={1}>
            {meta}
          </Text>
        </View>
        {item.reported ? (
          <Text style={[styles.reported, { color: colors.textSecondary }]}>Reported</Text>
        ) : (
          <TouchableOpacity
            style={[styles.reportButton, { borderColor: colors.primary }]}
            onPress={() => setReporting(item)}
            accessibilityRole="button"
            accessibilityLabel={`Report ${item.name}`}
          >
            <Text style={[styles.reportText, { color: colors.primary }]}>Report</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  return (
    <Modal
      visible={isOpen}
      animationType="slide"
      transparent
      onRequestClose={reporting ? () => setReporting(null) : close}
    >
      {/* Full screen: clear of the notch or status bar and the home bar, on any phone. */}
      <ScreenLayout>
        <View style={[styles.header, { borderBottomColor: divider }]}>
          <TouchableOpacity onPress={close} style={styles.backButton}>
            <ChevronLeft size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.text }]}>Report a past chat</Text>
          <View style={{ width: 40 }} />
        </View>
        <Text style={[styles.intro, { color: colors.textSecondary }]}>
          Chats that ended in the last 30 days, after an unmatch or a deleted account. You can still report what
          happened; the chat is included with your report.
        </Text>

        {isLoading ? (
          <ActivityIndicator style={styles.center} color={colors.primary} />
        ) : isError ? (
          <View style={styles.center}>
            <Text style={{ color: colors.textSecondary }}>Could not load the list.</Text>
            <TouchableOpacity onPress={() => refetch()} style={{ marginTop: 12 }}>
              <Text style={{ color: colors.primary, fontWeight: '700' }}>Try again</Text>
            </TouchableOpacity>
          </View>
        ) : !data?.length ? (
          <View style={styles.center}>
            <MessageCircleOff size={40} color={colors.textSecondary} />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>No ended chats</Text>
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              When a chat ends because of an unmatch or a deleted account, it shows here for 30 days.
            </Text>
          </View>
        ) : (
          <FlatList
            data={data}
            keyExtractor={(item) => item.entity_id}
            renderItem={renderItem}
            contentContainerStyle={styles.list}
          />
        )}

        {reporting && (
          <KeyboardAvoidingView style={styles.formOverlay} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <TouchableOpacity
              style={StyleSheet.absoluteFill}
              activeOpacity={1}
              onPress={() => setReporting(null)}
              accessibilityLabel="Close"
            />
            <ReportForm
              key={reporting.entity_id}
              target={{
                entityId: reporting.entity_id,
                name: reporting.name,
                isGroup: reporting.type === 'group',
                endedChat: true,
              }}
              onClose={() => setReporting(null)}
            />
          </KeyboardAvoidingView>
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
  intro: { fontSize: 13, lineHeight: 18, paddingHorizontal: 20, paddingTop: 12 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 },
  emptyTitle: { fontSize: 16, fontWeight: '700', marginTop: 12 },
  emptyText: { fontSize: 14, textAlign: 'center', marginTop: 6 },
  list: { paddingHorizontal: 20, paddingVertical: 8 },
  item: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1 },
  avatar: { width: 48, height: 48, borderRadius: 24 },
  itemText: { flex: 1, marginLeft: 12 },
  name: { fontSize: 16, fontWeight: '600' },
  meta: { fontSize: 13, marginTop: 2 },
  reportButton: {
    minWidth: 84,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  reportText: { fontSize: 14, fontWeight: '600' },
  reported: { fontSize: 14, fontWeight: '600' },
  formOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
});
