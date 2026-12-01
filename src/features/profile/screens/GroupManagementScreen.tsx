import React from 'react';
import { View, Text, TouchableOpacity, ScrollView, ActivityIndicator } from 'react-native';
import { RefreshControl } from '../../../shared/components/RefreshControl';
import { useNavigation } from '@react-navigation/native';
import { ChevronLeft, Plus } from 'lucide-react-native';
import { ScreenLayout } from '../../../shared/components/layout/ScreenLayout';
import { useTheme } from '../../../shared/hooks/useTheme';
import { useGroupManagement } from '../hooks/useGroupManagement';
import { GroupCard } from '../components/group/GroupCard';
import { GroupFooter } from '../components/group/GroupFooter';
import { CreateGroupSheet } from '../components/group/CreateGroupSheet';
import { styles } from './GroupManagementScreen.styles';

export default function GroupManagementScreen() {
  const { colors } = useTheme();
  const navigation = useNavigation<any>();
  const {
    userData,
    group,
    isOwner,
    isLoadingGroup,
    refreshing,
    onRefresh,
    showCreateModal,
    setShowCreateModal,
    groupName,
    setGroupName,
    createGroupMutation,
    inviteLinkMutation,
    kickMemberMutation,
    disbandGroupMutation,
    handleKick,
    handleLeave,
    handleDisband,
    footerBusy,
  } = useGroupManagement();

  return (
    <ScreenLayout>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={[styles.roundButton, { backgroundColor: colors.surface }]}
          accessibilityRole="button"
          accessibilityLabel="Back to profile"
        >
          <ChevronLeft color={colors.text} size={24} strokeWidth={2.6} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]} accessibilityRole="header">Group Management</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, group && styles.contentWithFooter]}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} tintColor={colors.primary} />
        }
      >
        <Text style={[styles.label, styles.sectionLabel, { color: colors.textSecondary }]}>Your group</Text>

        {isLoadingGroup ? (
          <ActivityIndicator size="small" color={colors.primary} style={styles.loader} />
        ) : !group ? (
          <TouchableOpacity
            style={[styles.card, styles.createCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
            onPress={() => setShowCreateModal(true)}
            accessibilityRole="button"
            accessibilityLabel="Start a New Group"
          >
            <View style={[styles.iconTile, { backgroundColor: colors.primarySoft }]}>
              <Plus size={24} color={colors.primaryText} strokeWidth={2.4} />
            </View>
            <View style={styles.flexText}>
              <Text style={[styles.groupName, { color: colors.text }]}>Start a New Group</Text>
              <Text style={[styles.mutedText, { color: colors.textSecondary }]}>
                Create a group to swipe and match as a squad
              </Text>
            </View>
          </TouchableOpacity>
        ) : (
          <GroupCard
            group={group}
            userId={userData.id}
            isOwner={isOwner}
            onDisband={handleDisband}
            isDisbanding={disbandGroupMutation.isPending}
            onKick={handleKick}
            isKicking={kickMemberMutation.isPending}
          />
        )}

        <View style={[styles.card, styles.infoCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.label, styles.infoLabel, { color: colors.textSecondary }]}>How groups work</Text>
          {[
            { icon: '🎯', title: 'Unified Swiping', desc: 'Swipe and discover as a group.' },
            { icon: '🤝', title: 'Group Matching', desc: 'Match with other groups or solo users.' },
            { icon: '💬', title: 'Group Messages', desc: 'All group members can see conversations.' },
          ].map((item) => (
            <View key={item.title} style={styles.infoRow}>
              <View style={[styles.infoEmoji, { backgroundColor: colors.surface2 }]}>
                <Text style={styles.infoEmojiText}>{item.icon}</Text>
              </View>
              <View style={styles.flexText}>
                <Text style={[styles.infoTitle, { color: colors.text }]}>{item.title}</Text>
                <Text style={[styles.mutedText, { color: colors.textSecondary }]}>{item.desc}</Text>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>

      {group && (
        <GroupFooter
          groupName={group.name}
          isOwner={isOwner}
          busy={footerBusy}
          onInvite={() => inviteLinkMutation.mutate(group.id)}
          onLeave={handleLeave}
        />
      )}

      <CreateGroupSheet
        visible={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        groupName={groupName}
        setGroupName={setGroupName}
        onCreate={(name) => createGroupMutation.mutate(name)}
        isCreating={createGroupMutation.isPending}
      />
    </ScreenLayout>
  );
}
