import axiosClient from './axiosClient';

export const userApi = {
  // ── Auth ──────────────────────────────────────────────
  login: async (credentials) => {
    // credentials: { email, password, role }
    const { data } = await axiosClient.post('/auth/login', credentials);
    return data;
  },

  logout: async () => {
    const { data } = await axiosClient.post('/auth/logout');
    return data;
  },

  getProfile: async () => {
    const { data } = await axiosClient.get('/auth/me');
    return data;
  },

  // ── Victim self-registration ─────────────────────────
  registerVictim: async ({ firNumber, mobile, email, password }) => {
    const { data } = await axiosClient.post('/auth/register-victim', {
      firNumber,
      mobile,
      email,
      password,
    });
    return data;
  },

  // ── Invite-link password setup ───────────────────────
  validateInviteToken: async (token) => {
    const { data } = await axiosClient.get(`/auth/invite/${token}`);
    return data;
  },

  setupPassword: async (token, password) => {
    const { data } = await axiosClient.post('/auth/setup-password', {
      token,
      password,
    });
    return data;
  },

  // ── Admin: user management ───────────────────────────
  getUsers: async () => {
    const { data } = await axiosClient.get('/admin/users');
    return data;
  },

  inviteUser: async (userData) => {
    // userData: { name, email, role, badgeId, department }
    const { data } = await axiosClient.post('/admin/users/invite', userData);
    return data;
  },

  resendInvite: async (userId) => {
    const { data } = await axiosClient.post(`/admin/users/${userId}/resend-invite`);
    return data;
  },

  toggleUserStatus: async (userId) => {
    const { data } = await axiosClient.patch(`/admin/users/${userId}/status`);
    return data;
  },
};
