import React, { useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQueryClient } from '@tanstack/react-query';
import { ChevronLeft } from 'lucide-react-native';

import { font } from '../../../shared/theme/theme';
import { showAlert } from '../../../shared/alert/showAlert';
import { eventKeys } from '../../../services/api/event';
import { apiMessage } from '../../../lib/apiError';
import { RefreshControl } from '../../../shared/components/RefreshControl';
import { useToastStore } from '../../../store/useToastStore';
import { useEventContext } from '../EventThemeContext';
import EventStatusBar from './EventStatusBar';

/** The pieces Manage and its pages are built from, in the event's colors. */

export const toast = (m: string) => useToastStore.getState().showToast(m, 'success');
export const fail = (title: string) => (err: unknown) => showAlert(title, apiMessage(err, 'Please try again.'));

/**
 * Pull to refresh for Manage and its pages: reloads everything on screen
 * about the event (its counts, requests, invitations, participants, matches).
 */
export function useEventRefresh() {
  const { event, theme } = useEventContext();
  const queryClient = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await queryClient.refetchQueries({ queryKey: eventKeys.detail(event.id), type: 'active' });
    } finally {
      setRefreshing(false);
    }
  };
  return <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.text} />;
}

export function ManageCard({ label, children, list = false }: { label: string; children: React.ReactNode; list?: boolean }) {
  const { theme } = useEventContext();
  return (
    <View style={[kit.card, list && kit.listCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <Text style={[kit.label, { color: theme.textSecondary }]} accessibilityRole="header">
        {label}
      </Text>
      {children}
    </View>
  );
}

export function ManageButton({
  label,
  onPress,
  busy,
  disabled,
  ghost,
  icon,
}: {
  label: string;
  onPress: () => void;
  busy?: boolean;
  disabled?: boolean;
  ghost?: boolean;
  icon?: React.ReactNode;
}) {
  const { theme } = useEventContext();
  return (
    <TouchableOpacity
      style={[
        kit.button,
        ghost ? { backgroundColor: theme.background, borderColor: theme.border, borderWidth: 1 } : [kit.filled, { backgroundColor: theme.primary }],
        (disabled || busy) && kit.dimmed,
      ]}
      onPress={onPress}
      disabled={disabled || busy}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled, busy: !!busy }}
    >
      {busy ? (
        <ActivityIndicator color={ghost ? theme.text : theme.onPrimary} />
      ) : (
        <>
          {icon}
          <Text style={[kit.buttonText, { color: ghost ? theme.text : theme.onPrimary }]}>{label}</Text>
        </>
      )}
    </TouchableOpacity>
  );
}

/**
 * A page opened from Manage: a back button and its title on the event's
 * color, then its cards. `footer` floats at the bottom (the bulk bar).
 */
export function ManagePage({
  title,
  children,
  footer,
  footerSpace = 0,
}: {
  title: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  footerSpace?: number;
}) {
  const { theme } = useEventContext();
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const refresh = useEventRefresh();
  return (
    <View style={[kit.screen, { backgroundColor: theme.background }]}>
      <View style={[kit.header, { backgroundColor: theme.primary, paddingTop: insets.top + 18 }]}>
        <EventStatusBar light={theme.onPrimary === '#FFFFFF'} />
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={[kit.headerBack, { borderColor: theme.onPrimaryBorder }]}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityLabel="Back to Manage"
        >
          <ChevronLeft size={22} color={theme.onPrimary} strokeWidth={2.6} />
        </TouchableOpacity>
        <Text style={[kit.headerTitle, { color: theme.onPrimary }]} numberOfLines={1} accessibilityRole="header">
          {title}
        </Text>
      </View>
      <ScrollView
        style={{ backgroundColor: theme.background }}
        contentContainerStyle={[kit.content, { paddingBottom: Math.max(insets.bottom, 16) + 12 + footerSpace }]}
        keyboardShouldPersistTaps="handled"
        refreshControl={refresh}
      >
        {children}
      </ScrollView>
      {footer}
    </View>
  );
}

export const kit = StyleSheet.create({
  screen: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  headerBack: { width: 40, height: 40, borderRadius: 999, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  headerTitle: { ...font('extrabold', 22, 28), letterSpacing: -0.3, flex: 1 },
  content: { paddingHorizontal: 10, paddingTop: 12, gap: 10 },
  card: { borderRadius: 22, borderWidth: 1, padding: 18, gap: 14 },
  listCard: { paddingTop: 14, paddingRight: 10, paddingBottom: 10, gap: 4 },
  label: { ...font('bold', 12), letterSpacing: 1, textTransform: 'uppercase' },
  button: { height: 48, borderRadius: 999, paddingHorizontal: 20, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' },
  filled: {
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 4,
  },
  dimmed: { opacity: 0.45 },
  buttonText: { ...font('extrabold', 15) },
  hint: { ...font('medium', 13, 18) },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56 },
  who: { ...font('bold', 15), flex: 1, minWidth: 0 },
  x: { width: 44, height: 44, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  xSpace: { width: 44 },
  more: { height: 44, marginTop: 4, marginRight: 8, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  moreText: { ...font('extrabold', 14) },
});
