/** Group Management footer button: invite (owner) or leave (member), over a fade. */
import React from 'react';
import { Text, TouchableOpacity, ActivityIndicator, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Share2, LogOut } from 'lucide-react-native';
import { useTheme } from '../../../../shared/hooks/useTheme';
import { font, radius } from '../../../../shared/theme/theme';

interface GroupFooterProps {
  groupName: string;
  isOwner: boolean;
  busy: boolean;
  onInvite: () => void;
  onLeave: () => void;
}

export function GroupFooter({ groupName, isOwner, busy, onInvite, onLeave }: GroupFooterProps) {
  const { colors } = useTheme();

  return (
    <LinearGradient
      colors={[colors.background + '00', colors.background, colors.background]}
      locations={[0, 0.4, 1]}
      style={styles.footer}
      pointerEvents="box-none"
    >
      <TouchableOpacity
        style={[styles.footerButton, { backgroundColor: colors.primary, shadowColor: colors.primary }]}
        onPress={isOwner ? onInvite : onLeave}
        disabled={busy}
        accessibilityRole="button"
        accessibilityLabel={isOwner ? `Invite to ${groupName}` : 'Leave Group'}
        accessibilityState={{ disabled: busy, busy }}
      >
        {busy ? (
          <ActivityIndicator size="small" color={colors.white} />
        ) : isOwner ? (
          <>
            <Share2 size={19} color={colors.white} strokeWidth={2.2} />
            <Text style={[styles.footerButtonText, { color: colors.white }]} numberOfLines={1}>
              Invite to {groupName}
            </Text>
          </>
        ) : (
          <>
            <LogOut size={19} color={colors.white} strokeWidth={2.2} />
            <Text style={[styles.footerButtonText, { color: colors.white }]}>Leave Group</Text>
          </>
        )}
      </TouchableOpacity>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingTop: 24,
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  footerButton: {
    height: 54,
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 20,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 20,
    elevation: 6,
  },
  footerButtonText: {
    ...font('extrabold', 15),
    flexShrink: 1,
  },
});
