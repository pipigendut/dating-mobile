import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { Users, Check, XCircle, ChevronLeft } from 'lucide-react-native';
import { ScreenLayout } from '../../../shared/components/layout/ScreenLayout';
import { useTheme } from '../../../shared/hooks/useTheme';
import { font, radius } from '../../../shared/theme/theme';
import { useUserStore } from '../../../store/useUserStore';
import { useGroupStore } from '../../../store/useGroupStore';
import { groupService, ValidateInviteResponse } from '../../../services/api/group';

export default function InviteAcceptScreen() {
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  const { colors } = useTheme();
  const { token: paramToken } = route.params || {};
  // Handle both path param (:token) or query param (?token=)
  const token = paramToken || route.params?.token;
  const { refreshUser } = useUserStore();
  const { group: currentGroup } = useGroupStore();

  const [isLoading, setIsLoading] = useState(true);
  const [isAccepting, setIsAccepting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [inviteData, setInviteData] = useState<ValidateInviteResponse | null>(null);

  const isAlreadyInThisGroup = currentGroup?.id === inviteData?.group_id;

  useEffect(() => {
    if (!token) {
      setError('Invalid invitation link');
      setIsLoading(false);
      return;
    }
    validateInvite();
  }, [token]);

  const validateInvite = async () => {
    try {
      setIsLoading(true);
      const data = await groupService.validateInvite(token as string);

      // An invalid or expired invite is an error answer, caught below.
      if (data.is_valid) {
        setInviteData(data);
      } else {
        setError('Invitation is no longer valid');
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to validate invitation');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAccept = async () => {
    try {
      setIsAccepting(true);
      const res = await groupService.acceptInvite(token as string);

      if (res.status === 200) {
        // Refresh user store to get new active_entity_id
        await refreshUser();
        // Go to Home
        navigation.reset({
          index: 0,
          routes: [{ name: 'Main' }],
        });
      } else {
        setError(res.data?.message || 'Failed to accept invitation');
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to join group');
    } finally {
      setIsAccepting(false);
    }
  };

  const backButton = (
    <View style={styles.header}>
      <TouchableOpacity
        style={[styles.roundButton, { backgroundColor: colors.surface }]}
        onPress={() => navigation.goBack()}
        accessibilityRole="button"
        accessibilityLabel="Back"
      >
        <ChevronLeft color={colors.text} size={24} strokeWidth={2.6} />
      </TouchableOpacity>
    </View>
  );

  if (isLoading) {
    return (
      <ScreenLayout>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={[styles.loadingText, { color: colors.textSecondary }]}>Validating invitation...</Text>
        </View>
      </ScreenLayout>
    );
  }

  if (error) {
    return (
      <ScreenLayout>
        {backButton}
        <View style={styles.content}>
          <View style={[styles.iconHalo, { backgroundColor: colors.primarySoft }]}>
            <View style={[styles.iconCircle, { backgroundColor: colors.primarySoft }]}>
              <XCircle size={54} color={colors.primaryText} strokeWidth={1.9} />
            </View>
          </View>
          <Text style={[styles.title, { color: colors.text }]} accessibilityRole="header">Oops!</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>{error}</Text>
        </View>
        <View style={styles.actions}>
          <TouchableOpacity
            style={[styles.primaryButton, styles.redShadow, { backgroundColor: colors.primary, shadowColor: colors.primary }]}
            onPress={() => navigation.navigate('Main')}
            accessibilityRole="button"
          >
            <Text style={[styles.primaryButtonText, { color: colors.white }]}>Go to Home</Text>
          </TouchableOpacity>
        </View>
      </ScreenLayout>
    );
  }

  return (
    <ScreenLayout>
      {backButton}

      <View style={styles.content}>
        <View style={[styles.iconHalo, { backgroundColor: colors.primarySoft }]}>
          <View style={[styles.iconCircle, { backgroundColor: colors.primarySoft }]}>
            <Users size={54} color={colors.primaryText} strokeWidth={1.9} />
          </View>
        </View>

        <Text style={[styles.title, { color: colors.text }]} accessibilityRole="header">Double Date Invite!</Text>

        <View style={[styles.infoCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.infoText, { color: colors.textSecondary }]}>
            You have been invited to join the group:
          </Text>
          <Text style={[styles.groupName, { color: colors.primaryText }]}>{inviteData?.group_name}</Text>
        </View>

        <Text style={[styles.disclaimer, { color: colors.textSecondary }]}>
          By joining this group, you will be able to swipe together with your friend. You can only be in one group at a time.
        </Text>
      </View>

      <View style={styles.actions}>
        {isAlreadyInThisGroup && (
          <Text style={[styles.ownerMessage, { color: colors.textSecondary }]}>
            You are already a member of this group.
          </Text>
        )}

        <TouchableOpacity
          style={[
            styles.primaryButton,
            isAlreadyInThisGroup
              ? { backgroundColor: colors.surface2, borderColor: colors.border, borderWidth: 1 }
              : [styles.redShadow, { backgroundColor: colors.primary, shadowColor: colors.primary }],
          ]}
          onPress={handleAccept}
          disabled={isAccepting || isAlreadyInThisGroup}
          accessibilityRole="button"
          accessibilityState={{ disabled: isAccepting || isAlreadyInThisGroup, busy: isAccepting }}
        >
          {isAccepting ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <>
              <Check color={isAlreadyInThisGroup ? colors.textSecondary : colors.white} size={20} strokeWidth={2.8} />
              <Text style={[styles.primaryButtonText, { color: isAlreadyInThisGroup ? colors.textSecondary : colors.white }]}>
                {isAlreadyInThisGroup ? 'Your Group' : 'Accept & Join Group'}
              </Text>
            </>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.secondaryButton}
          onPress={() => navigation.navigate('Main')}
          disabled={isAccepting}
          accessibilityRole="button"
        >
          <Text style={[styles.secondaryButtonText, { color: colors.textSecondary }]}>Maybe later</Text>
        </TouchableOpacity>
      </View>
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    ...font('semibold', 15),
    marginTop: 16,
  },
  header: {
    paddingTop: 14,
    paddingBottom: 12,
    paddingHorizontal: 12,
  },
  roundButton: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
    alignItems: 'center',
    gap: 24,
    paddingTop: 70,
    paddingHorizontal: 20,
  },
  iconHalo: {
    width: 148,
    height: 148,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCircle: {
    width: 120,
    height: 120,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    ...font('extrabold', 28, 34),
    letterSpacing: -0.5,
    textAlign: 'center',
  },
  subtitle: {
    ...font('regular', 15, 22),
    textAlign: 'center',
  },
  infoCard: {
    alignSelf: 'stretch',
    paddingVertical: 20,
    paddingHorizontal: 18,
    borderRadius: radius.section,
    borderWidth: 1,
    alignItems: 'center',
    gap: 8,
  },
  infoText: {
    ...font('regular', 14),
    textAlign: 'center',
  },
  groupName: {
    ...font('extrabold', 22, 28),
    letterSpacing: -0.3,
    textAlign: 'center',
  },
  disclaimer: {
    ...font('regular', 13, 20),
    textAlign: 'center',
    paddingHorizontal: 6,
  },
  actions: {
    paddingHorizontal: 20,
    paddingBottom: 22,
    gap: 6,
  },
  ownerMessage: {
    ...font('semibold', 13),
    textAlign: 'center',
    marginBottom: 6,
  },
  primaryButton: {
    height: 54,
    borderRadius: radius.pill,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 20,
  },
  redShadow: {
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 20,
    elevation: 6,
  },
  primaryButtonText: {
    ...font('extrabold', 15),
  },
  secondaryButton: {
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButtonText: {
    ...font('bold', 15),
  },
});
