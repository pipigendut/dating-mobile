import React, { useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView } from 'react-native';
import { ChevronLeft, ChevronRight, LogOut, HelpCircle, Trash2, Palette, FileText, Shield } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import { useUserStore } from '../../../store/useUserStore';
import { useThemeStore } from '../../../store/useThemeStore';
import { useTheme } from '../../../shared/hooks/useTheme';
import { ScreenLayout } from '../../../shared/components/layout/ScreenLayout';
import { useNotificationStore } from '../../../store/useNotificationStore';
import { BlockedUsersModal } from '../components/BlockedUsersModal';
import { RecentChatsModal } from '../components/RecentChatsModal';
import { SignInMethodsSection } from '../components/SignInMethodsSection';
import { AccountSettingsSection } from '../components/settings/AccountSettingsSection';
import { AppIconModal } from '../components/settings/AppIconModal';
import { ThemeModal, themeOptions } from '../components/settings/ThemeModal';
import { DeleteAccountModal } from '../components/settings/DeleteAccountModal';
import { useLogout } from '../hooks/useLogout';
import { useDeleteAccount } from '../hooks/useDeleteAccount';
import { useDataExport } from '../hooks/useDataExport';
import { appVersion } from '../../../utils/device';
import { HELP_URL, openPage, PRIVACY_URL, TERMS_URL } from '../../../lib/legal';
import { styles } from './SettingsScreen.styles';


/** Settings, a screen of its own opened from the profile. */
export default function SettingsScreen() {
  const { userData } = useUserStore();
  const [isAppIconModalOpen, setIsAppIconModalOpen] = useState(false);
  const [isThemeModalOpen, setIsThemeModalOpen] = useState(false);
  const [isBlockedModalOpen, setIsBlockedModalOpen] = useState(false);
  const [isRecentChatsOpen, setIsRecentChatsOpen] = useState(false);
  const { themeMode, setThemeMode } = useThemeStore();
  const { colors } = useTheme();
  const navigation = useNavigation<any>();
  const { pushEnabled } = useNotificationStore();
  const { handleLogout, handleLogoutAll, clearSession } = useLogout();
  const { isDeleteModalOpen, setIsDeleteModalOpen, deleteConfirmText, setDeleteConfirmText, confirmDelete } =
    useDeleteAccount(clearSession);
  const { isExporting, handleDownloadData } = useDataExport();

  const currentThemeLabel = themeOptions.find(t => t.id === themeMode)?.label || 'System';

  return (
    <>
      <ScreenLayout>
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={[styles.roundButton, { backgroundColor: colors.surface }]}
            accessibilityRole="button"
            accessibilityLabel="Back to profile"
          >
            <ChevronLeft size={24} color={colors.text} strokeWidth={2.6} />
          </TouchableOpacity>
          <Text style={[styles.title, { color: colors.text }]} accessibilityRole="header">Settings</Text>
          <View style={styles.roundButton} />
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          {/* Account Settings */}
          <AccountSettingsSection
            email={userData.email}
            pushEnabled={pushEnabled}
            isExporting={isExporting}
            onDownloadData={handleDownloadData}
            onOpenBlocked={() => setIsBlockedModalOpen(true)}
            onOpenRecentChats={() => setIsRecentChatsOpen(true)}
          />

          {/* Sign-in methods */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>SIGN-IN METHODS</Text>
            <SignInMethodsSection />
          </View>

          {/* App Settings */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>APP SETTINGS</Text>
            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <TouchableOpacity style={[styles.item, { borderBottomColor: colors.border }]} onPress={() => setIsThemeModalOpen(true)}>
                <View style={styles.itemLeft}>
                  <Palette size={20} color={colors.textSecondary} />
                  <Text style={[styles.itemLabel, { color: colors.text }]}>Change Theme</Text>
                </View>
                <View style={styles.itemRight}>
                  <Text style={[styles.itemValue, { color: colors.textSecondary }]}>{currentThemeLabel}</Text>
                  <ChevronRight size={18} color={colors.textSecondary} />
                </View>
              </TouchableOpacity>

              {/* <TouchableOpacity style={[styles.item, { borderBottomColor: colors.border }]} onPress={() => setIsAppIconModalOpen(true)}>
                <View style={styles.itemLeft}>
                  <Smartphone size={20} color={colors.textSecondary} />
                  <Text style={[styles.itemLabel, { color: colors.text }]}>Change App Icon</Text>
                </View>
                <ChevronRight size={18} color={colors.textSecondary} />
              </TouchableOpacity> */}

              <TouchableOpacity style={[styles.item, styles.lastItem]} onPress={() => setIsDeleteModalOpen(true)}>
                <View style={styles.itemLeft}>
                  <Trash2 size={20} color={colors.error} />
                  <Text style={[styles.itemLabel, { color: colors.error }]}>Delete Account</Text>
                </View>
              </TouchableOpacity>
            </View>
          </View>

          {/* Support */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>SUPPORT</Text>
            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <TouchableOpacity style={[styles.item, { borderBottomColor: colors.border }]} onPress={() => openPage(HELP_URL)}>
                <View style={styles.itemLeft}>
                  <HelpCircle size={20} color={colors.textSecondary} />
                  <Text style={[styles.itemLabel, { color: colors.text }]}>Help & Support</Text>
                </View>
                <ChevronRight size={18} color={colors.textSecondary} />
              </TouchableOpacity>

              <TouchableOpacity style={[styles.item, { borderBottomColor: colors.border }]} onPress={() => openPage(TERMS_URL)} accessibilityRole="link">
                <View style={styles.itemLeft}>
                  <FileText size={20} color={colors.textSecondary} />
                  <Text style={[styles.itemLabel, { color: colors.text }]}>Terms of Service</Text>
                </View>
                <ChevronRight size={18} color={colors.textSecondary} />
              </TouchableOpacity>

              <TouchableOpacity style={[styles.item, styles.lastItem]} onPress={() => openPage(PRIVACY_URL)} accessibilityRole="link">
                <View style={styles.itemLeft}>
                  <Shield size={20} color={colors.textSecondary} />
                  <Text style={[styles.itemLabel, { color: colors.text }]}>Privacy Policy</Text>
                </View>
                <ChevronRight size={18} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>
          </View>

          <TouchableOpacity style={[styles.logoutBtn, { backgroundColor: colors.surface, borderColor: colors.border }]} onPress={handleLogout}>
            <LogOut size={20} color={colors.error} />
            <Text style={[styles.logoutText, { color: colors.error }]}>Logout</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.logoutAllBtn}
            onPress={handleLogoutAll}
            accessibilityRole="button"
            accessibilityHint="Signs you out on every phone and browser"
          >
            <Text style={[styles.logoutAllText, { color: colors.textSecondary }]}>Log out of all devices</Text>
          </TouchableOpacity>

          <View style={styles.footer}>
            <Text style={[styles.version, { color: colors.textSecondary }]}>Version {appVersion()}</Text>
            <Text style={[styles.copyright, { color: colors.textSecondary }]}>© 2024 Swipee Inc.</Text>
          </View>
        </ScrollView>
      </ScreenLayout>

      <BlockedUsersModal
        isOpen={isBlockedModalOpen}
        onClose={() => setIsBlockedModalOpen(false)}
      />

      <RecentChatsModal
        isOpen={isRecentChatsOpen}
        onClose={() => setIsRecentChatsOpen(false)}
      />

      {/* Change App Icon Modal */}
      <AppIconModal visible={isAppIconModalOpen} onClose={() => setIsAppIconModalOpen(false)} />

      {/* Change Theme Modal */}
      <ThemeModal
        visible={isThemeModalOpen}
        themeMode={themeMode}
        onSelect={setThemeMode}
        onClose={() => setIsThemeModalOpen(false)}
      />

      {/* Delete Account Modal */}
      <DeleteAccountModal
        visible={isDeleteModalOpen}
        deleteConfirmText={deleteConfirmText}
        setDeleteConfirmText={setDeleteConfirmText}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={confirmDelete}
      />
    </>
  );
}
