import apiClient from '../../lib/api';

export interface UpdateProfileRequest {
  full_name?: string;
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
  photos?: any[];
}

export const userService = {
  /**
   * Update user profile data
   */
  updateProfile: async (profileData: any) => {
    const response = await apiClient.patch('/users/profile', profileData);
    return response.data;
  },

  /**
   * Another user's public profile: no email, birthday or coordinates.
   */
  getProfile: async (userId: string) => {
    const response = await apiClient.get(`/users/profile/${userId}`);
    return response.data;
  },

  /**
   * Delete user account
   */
  deleteAccount: async () => {
    const response = await apiClient.delete('/users/profile');
    return response.data;
  },


  /**
   * Create a new dating group
   */
  createGroup: async (name: string) => {
    const response = await apiClient.post('/groups', { name });
    return response.data;
  },

  /**
   * Get the single dating group the user is a member of
   */
  getMyGroup: async () => {
    const response = await apiClient.get('/groups/me');
    return response.data;
  },

  /**
   * Generate an invite link for a specific group
   */
  generateInviteLink: async (groupId: string) => {
    const response = await apiClient.post(`/groups/${groupId}/invite-link`);
    return response.data;
  },

  /**
   * Get user notification settings
   */
  getNotificationSettings: async () => {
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

  updateNotificationSetting: async (settingId: string, isEnable: boolean) => {
    const response = await apiClient.post('/users/notifications', {
      notification_setting_id: settingId,
      is_enable: isEnable
    });
    return response.data;
  },

};
