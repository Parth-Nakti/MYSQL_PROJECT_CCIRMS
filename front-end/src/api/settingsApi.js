import axiosClient from './axiosClient';

export const settingsApi = {
  // Change password
  updatePassword: async (data) => {
    const { data: result } = await axiosClient.post('/settings/change-password', data);
    return result;
  },

  // Update email
  updateEmail: async (email) => {
    const { data: result } = await axiosClient.post('/settings/update-email', { email });
    return result;
  },

  // Profile photo (placeholder — no file upload route yet)
  updateProfilePhoto: async (file) => {
    return { success: true, message: 'Profile photo upload not yet implemented.' };
  },

  // Preferences (stored client-side in localStorage)
  updatePreferences: async (prefs) => {
    localStorage.setItem('ccirms-prefs', JSON.stringify(prefs));
    return { success: true };
  },

  // Logout all devices (JWT is stateless, just clear local)
  logoutAllDevices: async () => {
    await axiosClient.post('/auth/logout');
    return { success: true };
  },

  // Admin profile
  updateAdminProfile: async (data) => {
    const { data: result } = await axiosClient.post('/settings/update-email', { email: data.email });
    return result;
  },

  // System config (real data from DB)
  getSystemConfig: async () => {
    const { data } = await axiosClient.get('/settings/system-config');
    return data;
  },

  updateSystemConfigList: async (listName, items) => {
    return { success: true, message: 'Config update not yet implemented.' };
  },

  updateAdminNotifications: async (prefs) => {
    localStorage.setItem('ccirms-admin-notif', JSON.stringify(prefs));
    return { success: true };
  },

  getAuditLogs: async () => {
    // Audit logs would need a dedicated table; return empty for now
    return [];
  },

  updateSessionTimeout: async (timeoutMinutes) => {
    localStorage.setItem('ccirms-session-timeout', timeoutMinutes);
    return { success: true };
  },
};
