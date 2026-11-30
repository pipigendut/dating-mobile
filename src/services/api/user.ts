import apiClient from '../../lib/api';
import type { GroupResponse, OwnProfile, PublicProfile } from '../../shared/types/entity';
import type { NotificationSetting } from '../../store/useNotificationStore';

/**
 * A photo in PATCH /users/profile: an existing one by id (with _destroy to
 * remove it), or a new upload by media_id.
 */
export interface ProfilePhotoRequest {
  id?: string;
  media_id?: string;
  is_main: boolean;
  _destroy?: boolean;
}

/** PATCH /users/profile: only the fields sent change. */
export interface UpdateProfileRequest {
  full_name?: string;
  /** A new username (see shared/username); allowed once every 30 days. */
  username?: string;
  date_of_birth?: string; // YYYY-MM-DD
  status?: 'onboarding' | 'active';
  gender?: string;
  bio?: string;
  height_cm?: number;
  relationship_type?: string;
  interested_in?: string;
  location_city?: string;
  location_country?: string;
  latitude?: number;
  longitude?: number;
  interests?: string[];
  languages?: string[];
  photos?: ProfilePhotoRequest[];
  /** Off: hidden from Swipe (events only). */
  show_in_swipe?: boolean;
}

export const userService = {
  /**
   * Update user profile data
   */
  updateProfile: async (profileData: UpdateProfileRequest): Promise<OwnProfile> => {
    const response = await apiClient.patch('/users/profile', profileData);
    return response.data;
  },

  /**
   * Another user's public profile: no email, birthday or coordinates.
   */
  getProfile: async (userId: string): Promise<PublicProfile> => {
    const response = await apiClient.get(`/users/profile/${userId}`);
    return response.data;
  },

  /**
   * Delete user account
   */
  deleteAccount: async (): Promise<void> => {
    await apiClient.delete('/users/profile');
  },


  /**
   * Create a new dating group
   */
  createGroup: async (name: string): Promise<GroupResponse> => {
    const response = await apiClient.post('/groups', { name });
    return response.data;
  },

  /**
   * Get the single dating group the user is a member of
   */
  getMyGroup: async (): Promise<GroupResponse> => {
    const response = await apiClient.get('/groups/me');
    return response.data;
  },

  /**
   * Generate an invite link for a specific group
   */
  /** The link (an https URL) that opens the invite in the app or the web app. */
  generateInviteLink: async (groupId: string): Promise<string> => {
    const response = await apiClient.post(`/groups/${groupId}/invite-link`);
    return response.data;
  },

  /**
   * Get user notification settings
   */
  getNotificationSettings: async (): Promise<NotificationSetting[]> => {
    const response = await apiClient.get('/users/notifications');
    return response.data;
  },

  /**
   * Update a specific user notification setting using upsert logic
   */
  /** Whether the people the user chats with see when they are active. */
  getActiveStatus: async (): Promise<{ show_active: boolean }> => {
    const response = await apiClient.get('/users/active-status');
    return response.data;
  },

  setActiveStatus: async (showActive: boolean): Promise<{ show_active: boolean }> => {
    const response = await apiClient.put('/users/active-status', { show_active: showActive });
    return response.data;
  },

  updateNotificationSetting: async (settingId: string, isEnable: boolean): Promise<void> => {
    await apiClient.post('/users/notifications', {
      notification_setting_id: settingId,
      is_enable: isEnable
    });
  },

};
