import React from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { Users, Check, XCircle, ChevronLeft } from 'lucide-react-native';
import { ScreenLayout } from '../../../shared/components/layout/ScreenLayout';
import { useTheme } from '../../../shared/hooks/useTheme';
import { useInviteAccept } from '../hooks/useInviteAccept';
import { styles } from './InviteAcceptScreen.styles';

export default function InviteAcceptScreen() {
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  const { colors } = useTheme();
  const { token: paramToken } = route.params || {};
  // Handle both path param (:token) or query param (?token=)
  const token = paramToken || route.params?.token;
  const { isLoading, isAccepting, error, inviteData, isAlreadyInThisGroup, handleAccept } = useInviteAccept(
    token,
    navigation
  );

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
