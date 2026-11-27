import React from 'react';
import { View, Text, StyleSheet, Switch } from 'react-native';
import { Eye } from 'lucide-react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { userService } from '../../../services/api/user';
import { useChatStore } from '../../../store/useChatStore';
import { useToastStore } from '../../../store/useToastStore';
import { useTheme } from '../../../shared/hooks/useTheme';
import { font } from '../../../shared/theme/theme';

const activeStatusKey = ['users', 'active-status'];

/**
 * "Show when I'm active": whether the people the user chats with see when
 * they are online or were last active. It works both ways: off also hides
 * theirs from the user.
 */
export function ActiveStatusRow() {
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const { data } = useQuery({ queryKey: activeStatusKey, queryFn: userService.getActiveStatus });
  const showActive = data?.show_active ?? true;

  const mutation = useMutation({
    mutationFn: (show: boolean) => userService.setActiveStatus(show),
    onMutate: (show) => {
      queryClient.setQueryData(activeStatusKey, { show_active: show });
    },
    onSuccess: (res) => {
      const chat = useChatStore.getState();
      if (res.show_active) {
        chat.fetchConversations();
      } else {
        chat.clearPresence();
      }
    },
    onError: (_err, show) => {
      queryClient.setQueryData(activeStatusKey, { show_active: !show });
      useToastStore.getState().showToast('Could not change the setting. Try again.', 'error');
    },
  });

  return (
    <View style={[styles.item, { borderBottomColor: colors.border }]}>
      <View style={styles.itemLeft}>
        <Eye size={20} color={colors.textSecondary} />
        <View style={styles.text}>
          <Text style={[styles.label, { color: colors.text }]}>{"Show when I'm active"}</Text>
          <Text style={[styles.description, { color: colors.textSecondary }]}>
            {"Your matches see when you're online or were last active. Turn it off and you won't see theirs either."}
          </Text>
        </View>
      </View>
      <Switch
        value={showActive}
        onValueChange={(val) => mutation.mutate(val)}
        disabled={!data || mutation.isPending}
        trackColor={{ false: colors.surface2, true: colors.primarySoft }}
        thumbColor={showActive ? colors.primary : colors.textSecondary}
        accessibilityLabel="Show when I'm active"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    gap: 12,
  },
  itemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  text: {
    flex: 1,
    gap: 2,
  },
  label: {
    ...font('semibold', 15),
  },
  description: {
    ...font('regular', 12, 16),
  },
});
