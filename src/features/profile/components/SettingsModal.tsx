import React, { useState } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ScrollView, Linking, TextInput, ActivityIndicator } from 'react-native';
import { X, ChevronRight, LogOut, Bell, Shield, HelpCircle, Trash2, Sun, Moon, Monitor, Palette, Check, Ban, Flag, Receipt, FileText, Download } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import { useUserStore } from '../../../store/useUserStore';
import { authService } from '../../../services/api/auth';
import { userService } from '../../../services/api/user';
import { signOutWithGoogle } from '../../auth/services/googleAuth';
import { useToastStore } from '../../../store/useToastStore';
import { useChatStore } from '../../../store/useChatStore';
import { useBoostStore } from '../../../store/useBoostStore';
import { useQueryClient } from '@tanstack/react-query';
import { useThemeStore, ThemeMode } from '../../../store/useThemeStore';
import { useTheme } from '../../../shared/hooks/useTheme';
import { font, radius } from '../../../shared/theme/theme';
import { useNotificationStore } from '../../../store/useNotificationStore';
import { NotificationSettingsModal } from './NotificationSettingsModal';
import { pushSupported } from '../../../services/notifications/FCMService';
import { BlockedUsersModal } from './BlockedUsersModal';
import { RecentChatsModal } from './RecentChatsModal';
import { ActiveStatusRow } from './ActiveStatusRow';
import { SignInMethodsSection } from './SignInMethodsSection';
import { appVersion } from '../../../utils/device';
import { HELP_URL, PRIVACY_URL, TERMS_URL } from '../../payments/legal';
import { showAlert } from '../../../shared/alert/showAlert';
import { dataExportErrorMessage, dataExportFileName, dataExportService } from '../../../services/api/dataExport';
import { deliverJsonFile, savesToDownloads } from '../../../services/jsonFile';


interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function SettingsModal({ isOpen, onClose }: SettingsModalProps) {
  const { resetUser, userData } = useUserStore();
  const { resetChat } = useChatStore();
  const { reset: resetBoost } = useBoostStore();
  const queryClient = useQueryClient();
  const [isAppIconModalOpen, setIsAppIconModalOpen] = useState(false);
  const [isThemeModalOpen, setIsThemeModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isNotifModalOpen, setIsNotifModalOpen] = useState(false);
  const [isBlockedModalOpen, setIsBlockedModalOpen] = useState(false);
  const [isRecentChatsOpen, setIsRecentChatsOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [isExporting, setIsExporting] = useState(false);
  const { showToast } = useToastStore();
  const { themeMode, setThemeMode } = useThemeStore();
  const { colors } = useTheme();
  const navigation = useNavigation<any>();
  const { pushEnabled } = useNotificationStore();

  const handleLogout = () => {
    showAlert('Logout', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: async () => {
          try {
            // Signs out this device only; the server stops its push too.
            await authService.logout();
          } catch (e) {
            console.error('Logout error:', e);
          } finally {
            await clearSession();
          }
        }
      },
    ]);
  };

  // Forgets the signed-in user on this device.
  const clearSession = async () => {
    await signOutWithGoogle();
    await resetUser();
    resetChat();
    resetBoost();
    queryClient.clear();
    onClose();
  };

  const handleLogoutAll = () => {
    showAlert(
      'Log out of all devices',
      'You will be signed out on every phone and browser, this one too. Use it if you lost a device.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Log out everywhere',
          style: 'destructive',
          onPress: async () => {
            try {
              await authService.logoutAll();
            } catch (e: any) {
              showToast(e.response?.data?.message || 'Could not log out of all devices', 'error');
              return;
            }
            await clearSession();
          },
        },
      ]
    );
  };

  const confirmDelete = async () => {
    if (deleteConfirmText === 'DELETE') {
      try {
        // The server signs the account out everywhere.
        await userService.deleteAccount();
        setIsDeleteModalOpen(false);
        await clearSession();
        showToast('Account deleted successfully', 'success');
      } catch (e: any) {
        console.error('Delete account error:', e);
        if (e.response?.status === 409) {
          // An organizer of an event that is running cannot leave yet.
          setIsDeleteModalOpen(false);
          showAlert('Your event is running', e.response?.data?.message);
          return;
        }
        showToast(e.response?.data?.message || 'Failed to delete account', 'error');
      }
    }
  };


  // Download my data: one file with everything Swipee holds about the user.
  const handleDownloadData = () => {
    showAlert('Download my data', "We'll put everything Swipee holds about you in one file.", [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Download', onPress: downloadData },
    ]);
  };

  const downloadData = async () => {
    setIsExporting(true);
    try {
      let json: string;
      try {
        json = await dataExportService.download();
      } catch (e) {
        showToast(dataExportErrorMessage(e), 'error');
        return;
      }
      const name = dataExportFileName(new Date());
      try {
        await deliverJsonFile(name, json);
      } catch (e) {
        console.error('Saving the data export failed:', e);
        showToast('Could not save the file. Try again.', 'error');
        return;
      }
      if (savesToDownloads) showToast(`Saved ${name}`, 'success');
    } finally {
      setIsExporting(false);
    }
  };

  const openURL = (url: string) => {
    Linking.openURL(url).catch((err) => console.error("Couldn't load page", err));
  };

  const appIcons = [
    { id: 'default', label: 'Default', color: '#ef4444' },
    { id: 'dark', label: 'Dark', color: '#1f2937' },
    { id: 'gold', label: 'Gold', color: '#fbbf24' },
  ];

  const themeOptions: { id: ThemeMode; label: string; Icon: any; desc: string }[] = [
    { id: 'light', label: 'Light', Icon: Sun, desc: 'Always light mode' },
    { id: 'dark', label: 'Dark', Icon: Moon, desc: 'Always dark mode' },
    { id: 'system', label: 'System', Icon: Monitor, desc: 'Follow device settings' },
  ];

  const currentThemeLabel = themeOptions.find(t => t.id === themeMode)?.label || 'System';

  return (
    <>
      <Modal
        visible={isOpen}
        animationType="slide"
        transparent={true}
        onRequestClose={onClose}
      >
        <View style={styles.overlay}>
          <View style={[styles.content, { backgroundColor: colors.background }]}>
            <View style={[styles.header, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
              <Text style={[styles.title, { color: colors.text }]}>Settings</Text>
              <TouchableOpacity onPress={onClose} accessibilityRole="button" accessibilityLabel="Close settings" hitSlop={10}>
                <X size={24} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
              {/* Account Settings */}
              <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>ACCOUNT SETTINGS</Text>
                <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <View style={[styles.item, { borderBottomColor: colors.border }]}>
                    <View style={styles.itemLeft}>
                      <Shield size={20} color={colors.textSecondary} />
                      <Text style={[styles.itemLabel, { color: colors.text }]}>Email</Text>
                    </View>
                    <Text style={[styles.itemValue, { color: colors.textSecondary }]}>{userData.email}</Text>
                  </View>

                  {pushSupported && (
                    <TouchableOpacity
                      style={[styles.item, { borderBottomColor: colors.border }]}
                      onPress={() => setIsNotifModalOpen(true)}
                    >
                      <View style={styles.itemLeft}>
                        <Bell size={20} color={pushEnabled ? colors.primaryText : colors.textSecondary} />
                        <View>
                          <Text style={[styles.itemLabel, { color: colors.text }]}>Push Notifications</Text>
                        </View>
                      </View>
                      <ChevronRight size={18} color={colors.textSecondary} />
                    </TouchableOpacity>
                  )}

                  <ActiveStatusRow />

                  <TouchableOpacity
                    style={[styles.item, { borderBottomColor: colors.border }]}
                    onPress={() => {
                      onClose();
                      navigation.navigate('PurchaseHistory');
                    }}
                  >
                    <View style={styles.itemLeft}>
                      <Receipt size={20} color={colors.textSecondary} />
                      <Text style={[styles.itemLabel, { color: colors.text }]}>Purchase history</Text>
                    </View>
                    <ChevronRight size={18} color={colors.textSecondary} />
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.item, { borderBottomColor: colors.border }]}
                    onPress={handleDownloadData}
                    disabled={isExporting}
                    accessibilityRole="button"
                    accessibilityState={{ busy: isExporting, disabled: isExporting }}
                    accessibilityHint="Saves everything Swipee holds about you in one file"
                  >
                    <View style={styles.itemLeft}>
                      <Download size={20} color={colors.textSecondary} />
                      <Text style={[styles.itemLabel, { color: colors.text }]}>Download my data</Text>
                    </View>
                    {isExporting ? (
                      <View style={styles.itemRight}>
                        <ActivityIndicator size="small" color={colors.textSecondary} />
                        <Text style={[styles.itemValue, { color: colors.textSecondary }]}>Preparing…</Text>
                      </View>
                    ) : (
                      <ChevronRight size={18} color={colors.textSecondary} />
                    )}
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.item, { borderBottomColor: colors.border }]}
                    onPress={() => setIsBlockedModalOpen(true)}
                  >
                    <View style={styles.itemLeft}>
                      <Ban size={20} color={colors.textSecondary} />
                      <Text style={[styles.itemLabel, { color: colors.text }]}>Blocked</Text>
                    </View>
                    <ChevronRight size={18} color={colors.textSecondary} />
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.item, styles.lastItem]}
                    onPress={() => setIsRecentChatsOpen(true)}
                  >
                    <View style={styles.itemLeft}>
                      <Flag size={20} color={colors.textSecondary} />
                      <Text style={[styles.itemLabel, { color: colors.text }]}>Report a past chat</Text>
                    </View>
                    <ChevronRight size={18} color={colors.textSecondary} />
                  </TouchableOpacity>
                </View>
              </View>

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
                  <TouchableOpacity style={[styles.item, { borderBottomColor: colors.border }]} onPress={() => openURL(HELP_URL)}>
                    <View style={styles.itemLeft}>
                      <HelpCircle size={20} color={colors.textSecondary} />
                      <Text style={[styles.itemLabel, { color: colors.text }]}>Help & Support</Text>
                    </View>
                    <ChevronRight size={18} color={colors.textSecondary} />
                  </TouchableOpacity>

                  <TouchableOpacity style={[styles.item, { borderBottomColor: colors.border }]} onPress={() => openURL(TERMS_URL)} accessibilityRole="link">
                    <View style={styles.itemLeft}>
                      <FileText size={20} color={colors.textSecondary} />
                      <Text style={[styles.itemLabel, { color: colors.text }]}>Terms of Service</Text>
                    </View>
                    <ChevronRight size={18} color={colors.textSecondary} />
                  </TouchableOpacity>

                  <TouchableOpacity style={[styles.item, styles.lastItem]} onPress={() => openURL(PRIVACY_URL)} accessibilityRole="link">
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
          </View>
        </View>
      </Modal>

      <BlockedUsersModal
        isOpen={isBlockedModalOpen}
        onClose={() => setIsBlockedModalOpen(false)}
      />

      <RecentChatsModal
        isOpen={isRecentChatsOpen}
        onClose={() => setIsRecentChatsOpen(false)}
      />

      {/* Push Notification Settings Modal */}
      <NotificationSettingsModal
        isOpen={isNotifModalOpen}
        onClose={() => setIsNotifModalOpen(false)}
      />

      {/* Change App Icon Modal */}
      <Modal visible={isAppIconModalOpen} transparent animationType="fade">
        <View style={styles.subModalOverlay}>
          <View style={[styles.subModalContent, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.subModalHeader}>
              <Text style={[styles.subModalTitle, { color: colors.text }]}>Change App Icon</Text>
              <TouchableOpacity onPress={() => setIsAppIconModalOpen(false)} accessibilityRole="button" accessibilityLabel="Close" hitSlop={12}>
                <X size={20} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>
            <View style={styles.iconGrid}>
              {appIcons.map((icon) => (
                <TouchableOpacity key={icon.id} style={styles.iconItem} onPress={() => setIsAppIconModalOpen(false)}>
                  <View style={[styles.iconBox, { backgroundColor: icon.color }]} />
                  <Text style={[styles.iconLabel, { color: colors.text }]}>{icon.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>
      </Modal>

      {/* Change Theme Modal */}
      <Modal visible={isThemeModalOpen} transparent animationType="fade">
        <View style={styles.subModalOverlay}>
          <View style={[styles.subModalContent, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.subModalHeader}>
              <Text style={[styles.subModalTitle, { color: colors.text }]}>Change Theme</Text>
              <TouchableOpacity onPress={() => setIsThemeModalOpen(false)} accessibilityRole="button" accessibilityLabel="Close" hitSlop={12}>
                <X size={20} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>
            <View style={styles.themeList}>
              {themeOptions.map((option) => (
                <TouchableOpacity
                  key={option.id}
                  style={[
                    styles.themeItem,
                    { backgroundColor: colors.surface2, borderColor: colors.border },
                    themeMode === option.id && { backgroundColor: colors.primarySoft, borderColor: colors.primary },
                  ]}
                  onPress={() => {
                    setThemeMode(option.id);
                    setIsThemeModalOpen(false);
                  }}
                >
                  <View style={styles.themeItemLeft}>
                    <View style={[
                      styles.themeIconBox,
                      { backgroundColor: themeMode === option.id ? colors.primary : colors.surface }
                    ]}>
                      <option.Icon size={20} color={themeMode === option.id ? colors.white : colors.textSecondary} />
                    </View>
                    <View>
                      <Text style={[styles.themeItemLabel, { color: colors.text }]}>{option.label}</Text>
                      <Text style={[styles.themeItemDesc, { color: colors.textSecondary }]}>{option.desc}</Text>
                    </View>
                  </View>
                  {themeMode === option.id && <Check size={20} color={colors.primary} />}
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>
      </Modal>

      {/* Delete Account Modal */}
      <Modal visible={isDeleteModalOpen} transparent animationType="fade">
        <View style={styles.subModalOverlay}>
          <View style={[styles.subModalContent, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.subModalHeader}>
              <Text style={[styles.subModalTitle, { color: colors.text }]}>Confirm Deletion</Text>
              <TouchableOpacity onPress={() => setIsDeleteModalOpen(false)} accessibilityRole="button" accessibilityLabel="Close" hitSlop={12}>
                <X size={20} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>
            <View style={styles.deleteBody}>
              <Text style={[styles.deleteText, { color: colors.textSecondary }]}>
                Data will be deleted permanently, please type word <Text style={[styles.deleteWord, { color: colors.text }]}>DELETE</Text> in the text field below to confirm deletion of an object.
              </Text>
              <TextInput
                style={[styles.deleteInput, { borderColor: colors.border, color: colors.text, backgroundColor: colors.background }]}
                placeholder="DELETE"
                placeholderTextColor={colors.textSecondary}
                value={deleteConfirmText}
                onChangeText={setDeleteConfirmText}
                autoCapitalize="characters"
              />
              <View style={styles.subModalFooter}>
                <TouchableOpacity style={[styles.cancelBtn, { borderColor: colors.border }]} onPress={() => setIsDeleteModalOpen(false)}>
                  <Text style={[styles.cancelBtnText, { color: colors.textSecondary }]}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.deleteConfirmBtn, { backgroundColor: colors.primary }, deleteConfirmText !== 'DELETE' && styles.disabledBtn]}
                  disabled={deleteConfirmText !== 'DELETE'}
                  onPress={confirmDelete}
                >
                  <Text style={styles.deleteConfirmBtnText}>Delete</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  content: {
    height: '80%',
    borderTopLeftRadius: radius.card,
    borderTopRightRadius: radius.card,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
  },
  title: {
    ...font('extrabold', 22, 28),
  },
  scrollContent: {
    padding: 16,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    ...font('bold', 12),
    marginBottom: 10,
    marginLeft: 4,
    letterSpacing: 1,
  },
  card: {
    borderRadius: radius.section,
    borderWidth: 1,
    overflow: 'hidden',
  },
  item: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    minHeight: 56,
    borderBottomWidth: 1,
  },
  lastItem: {
    borderBottomWidth: 0,
  },
  itemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  itemLabel: {
    ...font('semibold', 15),
  },
  itemRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  itemValue: {
    ...font('medium', 14),
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: radius.pill,
    borderWidth: 1,
    gap: 10,
    marginTop: 8,
  },
  logoutText: {
    ...font('extrabold', 16),
  },
  logoutAllBtn: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
    marginBottom: 24,
  },
  logoutAllText: {
    ...font('semibold', 14),
  },
  footer: {
    alignItems: 'center',
    marginBottom: 40,
  },
  version: {
    ...font('medium', 12),
    marginBottom: 4,
  },
  copyright: {
    ...font('medium', 12),
  },
  subModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  subModalContent: {
    width: '100%',
    borderRadius: radius.section,
    borderWidth: 1,
    padding: 20,
  },
  subModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  subModalTitle: {
    ...font('extrabold', 18),
  },
  iconGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 20,
    justifyContent: 'center',
  },
  iconItem: {
    alignItems: 'center',
    gap: 8,
  },
  iconBox: {
    width: 60,
    height: 60,
    borderRadius: 15,
  },
  iconLabel: {
    ...font('medium', 12),
  },
  deleteBody: {
    gap: 20,
  },
  deleteText: {
    ...font('regular', 15, 22),
  },
  deleteWord: {
    ...font('extrabold', 15, 22),
  },
  deleteInput: {
    ...font('semibold', 16),
    borderWidth: 1,
    borderRadius: radius.control,
    padding: 12,
  },
  subModalFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
    marginTop: 10,
  },
  cancelBtn: {
    paddingHorizontal: 20,
    minHeight: 44,
    justifyContent: 'center',
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  cancelBtnText: {
    ...font('bold', 15),
  },
  deleteConfirmBtn: {
    paddingHorizontal: 20,
    minHeight: 44,
    justifyContent: 'center',
    borderRadius: radius.pill,
  },
  disabledBtn: {
    opacity: 0.5,
  },
  deleteConfirmBtnText: {
    ...font('extrabold', 15),
    color: '#FFFFFF',
  },
  themeList: {
    gap: 12,
  },
  themeItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 14,
    borderRadius: radius.control,
    borderWidth: 1,
  },
  themeItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  themeIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  themeItemLabel: {
    ...font('bold', 15),
  },
  themeItemDesc: {
    ...font('regular', 12),
    marginTop: 2,
  },
});
