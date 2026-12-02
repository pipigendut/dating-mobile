import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Platform } from 'react-native';
import { KeyRound, Mail } from 'lucide-react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { authErrorCode, authService, SignInMethods, SignInProvider } from '../../../services/api/auth';
import { googleSignInAvailable, signInWithGoogle } from '../../auth/services/googleAuth';
import GoogleWebButton from '../../auth/components/GoogleWebButton';
import { signInWithApple, useAppleSignInAvailable } from '../../auth/services/appleAuth';
import AppleSignInButton from '../../auth/components/AppleSignInButton';
import { methodLabel } from '../../auth/signInMethods';
import { useToastStore } from '../../../store/useToastStore';
import { useTheme } from '../../../shared/hooks/useTheme';
import { font, radius } from '../../../shared/theme/theme';
import { showAlert } from '../../../shared/alert/showAlert';
import { apiMessage } from '../../../lib/apiError';

const signInMethodsKey = ['users', 'sign-in-methods'];

const linkErrors: Record<string, string> = {
  email_mismatch: "That account's email is different from yours. Pick the account with your email.",
  linked_elsewhere: 'That account already signs in to another Swipee account.',
  already_linked: 'Another account of this provider is already connected.',
  last_method: "It's the only way you sign in, so it can't be disconnected.",
  email_unverified: 'That account has no verified email.',
  invalid_token: 'The sign-in could not be verified. Try again.',
};

/**
 * The ways the user signs in. One email is one account: an account made with
 * a password connects Google or Apple here (and the other way round), so the
 * user can sign in either way. Nothing is connected automatically. An Apple
 * ID that hides its email (a relay address) can still be connected.
 */
export function SignInMethodsSection() {
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const showToast = useToastStore((s) => s.showToast);
  const { data } = useQuery({ queryKey: signInMethodsKey, queryFn: authService.getSignInMethods });
  // Providers this device can connect: Apple on iOS and the web (appleAuth).
  const connectable: Record<SignInProvider, boolean> = { google: googleSignInAvailable, apple: useAppleSignInAvailable() };

  const onDone = (next: SignInMethods) => queryClient.setQueryData(signInMethodsKey, next);
  const onError = (error: any) =>
    showToast(linkErrors[authErrorCode(error) ?? ''] ?? apiMessage(error, 'Something went wrong. Try again.'), 'error');

  const connect = useMutation({
    // Apple's account always comes with the call (connectApple). Google's
    // comes from its button on the web; the phones ask for it here.
    mutationFn: async ({ provider, account }: { provider: SignInProvider; account?: { idToken: string } }) => {
      const picked = account ?? (await signInWithGoogle({ chooseAccount: true }));
      return picked ? authService.linkSignInMethod(provider, picked.idToken) : null;
    },
    onSuccess: (next, { provider }) => {
      if (!next) return; // cancelled
      onDone(next);
      showToast(`${methodLabel[provider]} connected. You can now sign in with it.`, 'success');
    },
    onError,
  });

  // Apple's sheet (on the web its popup, which needs the click) opens here,
  // before the mutation.
  const connectApple = async () => {
    try {
      const account = await signInWithApple();
      if (account) connect.mutate({ provider: 'apple', account });
    } catch (error) {
      onError(error);
    }
  };

  const disconnect = useMutation({
    mutationFn: (provider: SignInProvider) => authService.unlinkSignInMethod(provider),
    onSuccess: onDone,
    onError,
  });

  const confirmDisconnect = (provider: SignInProvider) =>
    showAlert(`Disconnect ${methodLabel[provider]}?`, `You won't be able to sign in with ${methodLabel[provider]} anymore.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Disconnect', style: 'destructive', onPress: () => disconnect.mutate(provider) },
    ]);

  if (!data) {
    return (
      <View style={[styles.card, styles.loading, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <ActivityIndicator color={colors.textSecondary} />
      </View>
    );
  }

  const methodCount = (data.has_password ? 1 : 0) + data.linked.length;
  // Linked providers, then the ones the user can still connect here.
  const providers = (['google', 'apple'] as SignInProvider[]).filter(
    (p) => data.linked.some((l) => l.provider === p) || (connectable[p] && data.available.includes(p)),
  );
  const busy = connect.isPending || disconnect.isPending;

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={[styles.item, { borderBottomColor: colors.border }, providers.length === 0 && styles.lastItem]}>
        <View style={styles.itemLeft}>
          <Mail size={20} color={colors.textSecondary} />
          <View style={styles.text}>
            <Text style={[styles.label, { color: colors.text }]}>Email and password</Text>
            <Text style={[styles.description, { color: colors.textSecondary }]}>
              {data.has_password ? data.email : 'No password: you sign in with the accounts below'}
            </Text>
          </View>
        </View>
      </View>

      {providers.map((provider, i) => {
        const linked = data.linked.find((l) => l.provider === provider);
        const last = i === providers.length - 1;
        return (
          <View key={provider} style={[styles.item, { borderBottomColor: colors.border }, last && styles.lastItem]}>
            <View style={styles.itemLeft}>
              <KeyRound size={20} color={linked ? colors.primaryText : colors.textSecondary} />
              <View style={styles.text}>
                <Text style={[styles.label, { color: colors.text }]}>{methodLabel[provider]}</Text>
                <Text style={[styles.description, { color: colors.textSecondary }]}>
                  {linked ? linked.email || 'Connected' : 'Not connected'}
                </Text>
              </View>
            </View>
            {linked ? (
              // The only way in stays: the server refuses it too.
              methodCount > 1 && (
                <TouchableOpacity onPress={() => confirmDisconnect(provider)} disabled={busy} accessibilityRole="button">
                  <Text style={[styles.action, { color: colors.textSecondary }]}>Disconnect</Text>
                </TouchableOpacity>
              )
            ) : provider === 'apple' ? (
              <AppleSignInButton compact onPress={connectApple} disabled={busy} />
            ) : Platform.OS === 'web' ? (
              <GoogleWebButton compact onAccount={(account) => connect.mutate({ provider, account })} />
            ) : (
              <TouchableOpacity onPress={() => connect.mutate({ provider })} disabled={busy} accessibilityRole="button">
                <Text style={[styles.action, { color: colors.primaryText }]}>Connect</Text>
              </TouchableOpacity>
            )}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.section,
    borderWidth: 1,
    overflow: 'hidden',
  },
  loading: {
    padding: 20,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    minHeight: 56,
    borderBottomWidth: 1,
    gap: 12,
  },
  lastItem: {
    borderBottomWidth: 0,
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
  action: {
    ...font('semibold', 14),
  },
});
