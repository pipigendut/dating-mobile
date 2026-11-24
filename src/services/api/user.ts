import apiClient from './client';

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
   * Get user profile by ID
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
};
