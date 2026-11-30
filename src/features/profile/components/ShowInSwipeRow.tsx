import React from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import { Flame } from 'lucide-react-native';

import { useShowInSwipe } from '../../../shared/hooks/useShowInSwipe';
import { useTheme } from '../../../shared/hooks/useTheme';
import { font } from '../../../shared/theme/theme';

/** "Show me in Swipe": off for people here for events only. */
export function ShowInSwipeRow() {
  const { colors } = useTheme();
  const { show, set, busy } = useShowInSwipe();

  return (
    <View style={[styles.item, { borderBottomColor: colors.border }]}>
      <View style={styles.itemLeft}>
        <Flame size={20} color={colors.textSecondary} />
        <View style={styles.text}>
          <Text style={[styles.label, { color: colors.text }]}>Show me in Swipe</Text>
          <Text style={[styles.description, { color: colors.textSecondary }]}>
            {"Off: people won't see you in Swipe and you won't swipe either. Events, matches and chats still work."}
          </Text>
        </View>
      </View>
      <Switch
        value={show}
        onValueChange={set}
        disabled={busy}
        trackColor={{ false: colors.surface2, true: colors.primarySoft }}
        thumbColor={show ? colors.primary : colors.textSecondary}
        accessibilityLabel="Show me in Swipe"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  item: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, borderBottomWidth: 1, gap: 12 },
  itemLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  text: { flex: 1, gap: 2 },
  label: { ...font('semibold', 15) },
  description: { ...font('regular', 12, 16) },
});
