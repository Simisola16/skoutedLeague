const BACKEND_URL = import.meta.env.VITE_API_URL || 
  (typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
    ? ''
    : 'https://api.skoutedyouthleague.com');

const API_BASE = `${BACKEND_URL}/api`;

function getAuthHeaders() {
  const token = localStorage.getItem('skouted_token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  };
}

function buildQuery(params = {}) {
  if (!params || typeof params !== 'object') return '';
  const cleanParams = {};
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '' && value !== 'undefined' && value !== 'null') {
      cleanParams[key] = value;
    }
  }
  const qs = new URLSearchParams(cleanParams).toString();
  return qs ? `?${qs}` : '';
}

export const api = {
  // Auth
  register: async (payload) => {
    const res = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    return res.json();
  },

  verifyOtp: async (email, otp) => {
    const res = await fetch(`${API_BASE}/auth/verify-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, otp })
    });
    return res.json();
  },

  resendOtp: async (email) => {
    const res = await fetch(`${API_BASE}/auth/resend-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email })
    });
    return res.json();
  },

  login: async (email, password) => {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    return res.json();
  },

  getMe: async () => {
    const res = await fetch(`${API_BASE}/auth/me`, {
      headers: getAuthHeaders()
    });
    if (res.status === 401) {
      try {
        localStorage.removeItem('skouted_token');
      } catch {}
    }
    return res.json();
  },

  // Teams
  getTeams: async () => {
    const res = await fetch(`${API_BASE}/teams`);
    return res.json();
  },

  getTeam: async (id) => {
    const res = await fetch(`${API_BASE}/teams/${id}`);
    return res.json();
  },

  createTeam: async (formData) => {
    const token = localStorage.getItem('skouted_token');
    const res = await fetch(`${API_BASE}/teams`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData // multipart/form-data
    });
    return res.json();
  },

  registerTeam: async (formData) => {
    const token = localStorage.getItem('skouted_token');
    const res = await fetch(`${API_BASE}/teams`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData // multipart/form-data
    });
    return res.json();
  },

  addPlayer: async (teamId, formData) => {
    try {
      const token = localStorage.getItem('skouted_token');
      const res = await fetch(`${API_BASE}/teams/${teamId}/players`, {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: formData
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        return {
          success: false,
          error: (data && data.error) || (data && data.message) || (res.status === 413 ? 'Photo file is too large to upload' : `Request failed (${res.status})`)
        };
      }
      return data || { success: false, error: 'Empty server response' };
    } catch (err) {
      console.error('[addPlayer Error]:', err);
      return {
        success: false,
        error: err.message === 'Failed to fetch'
          ? 'Network error: Unable to reach the server. Please check your internet connection or try with a smaller image.'
          : (err.message || 'Network error while adding player')
      };
    }
  },

  getPlayer: async (id) => {
    const res = await fetch(`${API_BASE}/players/${id}`);
    return res.json();
  },

  submitLineup: async (fixtureId, payload) => {
    const res = await fetch(`${API_BASE}/teams/lineup/${fixtureId}`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload)
    });
    return res.json();
  },

  followTeam: async (teamId, follow = true) => {
    const res = await fetch(`${API_BASE}/teams/${teamId}/follow`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ follow })
    });
    return res.json();
  },

  // Fixtures
  getFixtures: async (params = {}) => {
    const res = await fetch(`${API_BASE}/fixtures${buildQuery(params)}`);
    return res.json();
  },

  getFixture: async (id) => {
    const res = await fetch(`${API_BASE}/fixtures/${id}`);
    return res.json();
  },

  createFixture: async (payload) => {
    const res = await fetch(`${API_BASE}/fixtures`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload)
    });
    return res.json();
  },

  autoGenerateFixtures: async (payload) => {
    const res = await fetch(`${API_BASE}/fixtures/auto-generate`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload)
    });
    return res.json();
  },

  updateScore: async (id, homeScore, awayScore, minute, isClockRunning) => {
    const payload = { homeScore, awayScore };
    if (minute !== undefined) payload.minute = minute;
    if (isClockRunning !== undefined) payload.isClockRunning = isClockRunning;
    const res = await fetch(`${API_BASE}/fixtures/${id}/score`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload)
    });
    return res.json();
  },

  updatePeriod: async (id, status, minute, isClockRunning) => {
    const payload = { status };
    if (minute !== undefined) payload.minute = minute;
    if (isClockRunning !== undefined) payload.isClockRunning = isClockRunning;
    const res = await fetch(`${API_BASE}/fixtures/${id}/period`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload)
    });
    return res.json();
  },

  updateClock: async (id, payload) => {
    const res = await fetch(`${API_BASE}/fixtures/${id}/clock`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload)
    });
    return res.json();
  },

  rescheduleFixture: async (id, payload) => {
    const res = await fetch(`${API_BASE}/fixtures/${id}/reschedule`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload)
    });
    return res.json();
  },

  updateFixture: async (id, payload) => {
    const res = await fetch(`${API_BASE}/fixtures/${id}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload)
    });
    return res.json();
  },

  logMatchEvent: async (fixtureId, payload) => {
    const res = await fetch(`${API_BASE}/fixtures/${fixtureId}/events`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload)
    });
    return res.json();
  },

  updateMatchEvent: async (fixtureId, eventId, payload) => {
    const res = await fetch(`${API_BASE}/fixtures/${fixtureId}/events/${eventId}`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload)
    });
    return res.json();
  },

  deleteMatchEvent: async (fixtureId, eventId) => {
    const res = await fetch(`${API_BASE}/fixtures/${fixtureId}/events/${eventId}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
    return res.json();
  },

  updateStats: async (fixtureId, statsPayload) => {
    const res = await fetch(`${API_BASE}/fixtures/${fixtureId}/stats`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify(statsPayload)
    });
    return res.json();
  },

  deleteFixture: async (fixtureId) => {
    const res = await fetch(`${API_BASE}/fixtures/${fixtureId}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
    return res.json();
  },

  recalculateStandings: async () => {
    const res = await fetch(`${API_BASE}/fixtures/recalculate`, {
      method: 'POST',
      headers: getAuthHeaders()
    });
    return res.json();
  },

  // Standings & Leaders
  getStandings: async () => {
    const res = await fetch(`${API_BASE}/stats/standings`);
    return res.json();
  },

  getLeaders: async (params = {}) => {
    const res = await fetch(`${API_BASE}/stats/leaders${buildQuery(params)}`);
    return res.json();
  },

  // Fan Subscriptions
  subscribeFan: async (payload) => {
    const res = await fetch(`${API_BASE}/fans/subscribe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    return res.json();
  },

  // Web Push Notifications
  getVapidPublicKey: async () => {
    const res = await fetch(`${API_BASE}/push/vapid-public-key`);
    return res.json();
  },

  subscribePush: async (payload) => {
    const res = await fetch(`${API_BASE}/push/subscribe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    return res.json();
  },

  unsubscribePush: async (endpoint) => {
    const res = await fetch(`${API_BASE}/push/unsubscribe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ endpoint })
    });
    return res.json();
  },

  // Admin Protected Endpoints
  getAdminTeams: async (params = {}) => {
    const res = await fetch(`${API_BASE}/admin/teams${buildQuery(params)}`, {
      headers: getAuthHeaders()
    });
    return res.json();
  },

  getAdminTeamPlayers: async (teamId) => {
    const res = await fetch(`${API_BASE}/admin/teams/${teamId}/players`, {
      headers: getAuthHeaders()
    });
    return res.json();
  },

  updateAdminPlayer: async (playerId, payload, isFormData = false) => {
    const token = localStorage.getItem('skouted_token');
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    const useFormData = isFormData || (typeof FormData !== 'undefined' && payload instanceof FormData);
    if (!useFormData) {
      headers['Content-Type'] = 'application/json';
    }
    const res = await fetch(`${API_BASE}/admin/players/${playerId}`, {
      method: 'PATCH',
      headers,
      body: useFormData ? payload : JSON.stringify(payload)
    });
    return res.json();
  },

  addAdminPlayer: async (teamId, payload, isFormData = false) => {
    const token = localStorage.getItem('skouted_token');
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    const useFormData = isFormData || (typeof FormData !== 'undefined' && payload instanceof FormData);
    if (!useFormData) {
      headers['Content-Type'] = 'application/json';
    }
    const res = await fetch(`${API_BASE}/admin/teams/${teamId}/players`, {
      method: 'POST',
      headers,
      body: useFormData ? payload : JSON.stringify(payload)
    });
    return res.json();
  },

  sendAdminLineupReminder: async (fixtureId, teamId = null) => {
    const res = await fetch(`${API_BASE}/admin/fixtures/${fixtureId}/remind-lineup`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ teamId })
    });
    return res.json();
  },

  verifyAdminTeam: async (teamId, status = 'Verified') => {
    const res = await fetch(`${API_BASE}/admin/teams/${teamId}/verify`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ status })
    });
    return res.json();
  },

  approveAdminTeam: async (teamId) => {
    const res = await fetch(`${API_BASE}/admin/teams/${teamId}/approve`, {
      method: 'POST',
      headers: getAuthHeaders()
    });
    return res.json();
  },

  rejectAdminTeam: async (teamId, rejectionReason = '') => {
    const res = await fetch(`${API_BASE}/admin/teams/${teamId}/reject`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ rejectionReason })
    });
    return res.json();
  },

  revokeAdminTeam: async (teamId) => {
    const res = await fetch(`${API_BASE}/admin/teams/${teamId}/revoke`, {
      method: 'POST',
      headers: getAuthHeaders()
    });
    return res.json();
  },

  lockAdminTeam: async (teamId, reason = '') => {
    const res = await fetch(`${API_BASE}/admin/teams/${teamId}/lock`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ reason })
    });
    return res.json();
  },

  unlockAdminTeam: async (teamId) => {
    const res = await fetch(`${API_BASE}/admin/teams/${teamId}/unlock`, {
      method: 'POST',
      headers: getAuthHeaders()
    });
    return res.json();
  },

  loginAsTeam: async (teamId) => {
    const res = await fetch(`${API_BASE}/admin/teams/${teamId}/login-as`, {
      method: 'POST',
      headers: getAuthHeaders()
    });
    return res.json();
  },

  // Admin Trash & Recovery Management
  getAdminTrash: async () => {
    const res = await fetch(`${API_BASE}/admin/trash`, {
      headers: getAuthHeaders()
    });
    return res.json();
  },

  trashAdminTeam: async (teamId) => {
    const res = await fetch(`${API_BASE}/admin/teams/${teamId}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
    return res.json();
  },

  restoreAdminTeam: async (teamId) => {
    const res = await fetch(`${API_BASE}/admin/teams/${teamId}/restore`, {
      method: 'POST',
      headers: getAuthHeaders()
    });
    return res.json();
  },

  permanentlyDeleteAdminTeam: async (teamId) => {
    const res = await fetch(`${API_BASE}/admin/teams/${teamId}/permanent`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
    return res.json();
  },

  trashAdminFixture: async (fixtureId) => {
    const res = await fetch(`${API_BASE}/fixtures/${fixtureId}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
    return res.json();
  },

  restoreAdminFixture: async (fixtureId) => {
    const res = await fetch(`${API_BASE}/fixtures/${fixtureId}/restore`, {
      method: 'POST',
      headers: getAuthHeaders()
    });
    return res.json();
  },

  permanentlyDeleteAdminFixture: async (fixtureId) => {
    const res = await fetch(`${API_BASE}/fixtures/${fixtureId}?permanent=true`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
    return res.json();
  },

  trashAdminPlayer: async (playerId) => {
    const res = await fetch(`${API_BASE}/admin/players/${playerId}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
    return res.json();
  },

  restoreAdminPlayer: async (playerId) => {
    const res = await fetch(`${API_BASE}/admin/players/${playerId}/restore`, {
      method: 'POST',
      headers: getAuthHeaders()
    });
    return res.json();
  },

  permanentlyDeleteAdminPlayer: async (playerId) => {
    const res = await fetch(`${API_BASE}/admin/players/${playerId}/permanent`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
    return res.json();
  },

  emptyAdminTrash: async () => {
    const res = await fetch(`${API_BASE}/admin/trash/empty`, {
      method: 'POST',
      headers: getAuthHeaders()
    });
    return res.json();
  },

  // Authenticated Team Manager Dashboard Endpoints
  getTeamDashboard: async () => {
    const res = await fetch(`${API_BASE}/team/dashboard`, {
      headers: getAuthHeaders()
    });
    return res.json();
  },

  getTeamRoster: async () => {
    const res = await fetch(`${API_BASE}/team/roster`, {
      headers: getAuthHeaders()
    });
    return res.json();
  },

  addTeamPlayer: async (formData) => {
    try {
      const token = localStorage.getItem('skouted_token');
      const res = await fetch(`${API_BASE}/team/roster`, {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: formData // FormData
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        return {
          success: false,
          error: (data && data.error) || (data && data.message) || (res.status === 413 ? 'Photo file is too large to upload' : `Request failed (${res.status})`)
        };
      }
      return data || { success: false, error: 'Empty server response' };
    } catch (err) {
      console.error('[addTeamPlayer Error]:', err);
      return {
        success: false,
        error: err.message === 'Failed to fetch'
          ? 'Network error: Unable to reach the server. Please check your internet connection or try with a smaller image.'
          : (err.message || 'Network error while registering squad player')
      };
    }
  },

  updateTeamPlayer: async (playerId, formDataOrJson, isFormData = false) => {
    const token = localStorage.getItem('skouted_token');
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    if (!isFormData) headers['Content-Type'] = 'application/json';

    const res = await fetch(`${API_BASE}/team/roster/${playerId}`, {
      method: 'PUT',
      headers,
      body: isFormData ? formDataOrJson : JSON.stringify(formDataOrJson)
    });
    return res.json();
  },

  deleteTeamPlayer: async (playerId) => {
    const res = await fetch(`${API_BASE}/team/roster/${playerId}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
    return res.json();
  },

  getTeamFixtures: async () => {
    const res = await fetch(`${API_BASE}/team/fixtures`, {
      headers: getAuthHeaders()
    });
    return res.json();
  },

  submitTeamLineup: async (payload) => {
    const res = await fetch(`${API_BASE}/team/lineup`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload)
    });
    return res.json();
  },

  getTeamProfile: async () => {
    const res = await fetch(`${API_BASE}/team/profile`, {
      headers: getAuthHeaders()
    });
    return res.json();
  },

  updateTeamProfile: async (formData) => {
    const token = localStorage.getItem('skouted_token');
    const res = await fetch(`${API_BASE}/team/profile`, {
      method: 'PUT',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData // FormData
    });
    return res.json();
  },

  changeTeamPassword: async (currentPassword, newPassword) => {
    const res = await fetch(`${API_BASE}/team/change-password`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ currentPassword, newPassword })
    });
    return res.json();
  },

  // Competition & Transfer Window Settings Endpoints
  getLeagueSettings: async () => {
    const res = await fetch(`${API_BASE}/league/settings`);
    return res.json();
  },

  getPublicSettings: async () => {
    const res = await fetch(`${API_BASE}/settings`);
    return res.json();
  },

  getAdminSettings: async () => {
    const res = await fetch(`${API_BASE}/admin/settings`, {
      headers: getAuthHeaders()
    });
    return res.json();
  },

  updateAdminSettings: async (settingsData) => {
    const res = await fetch(`${API_BASE}/admin/settings`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify(settingsData)
    });
    return res.json();
  },

  updateAboutImage: async (formDataOrPayload) => {
    const token = localStorage.getItem('skouted_token');
    const isFormData = typeof FormData !== 'undefined' && formDataOrPayload instanceof FormData;
    const res = await fetch(`${API_BASE}/admin/about-image`, {
      method: 'POST',
      headers: isFormData
        ? (token ? { Authorization: `Bearer ${token}` } : {})
        : getAuthHeaders(),
      body: isFormData ? formDataOrPayload : JSON.stringify(formDataOrPayload)
    });
    return res.json();
  },

  broadcastTransferWindowEmail: async () => {
    const res = await fetch(`${API_BASE}/admin/settings/broadcast-transfer-window`, {
      method: 'POST',
      headers: getAuthHeaders()
    });
    return res.json();
  },

  // News Endpoints
  getNews: async (params = {}) => {
    const res = await fetch(`${API_BASE}/news${buildQuery(params)}`);
    return res.json();
  },

  getNewsArticle: async (slug) => {
    const res = await fetch(`${API_BASE}/news/${slug}`);
    return res.json();
  },

  createNewsArticle: async (formData) => {
    const token = localStorage.getItem('skouted_token');
    const res = await fetch(`${API_BASE}/news`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData
    });
    return res.json();
  },

  updateNewsArticle: async (id, formData) => {
    const token = localStorage.getItem('skouted_token');
    const res = await fetch(`${API_BASE}/news/${id}`, {
      method: 'PUT',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData
    });
    return res.json();
  },

  deleteNewsArticle: async (id) => {
    const res = await fetch(`${API_BASE}/news/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
    return res.json();
  },

  // Podcasts Endpoints
  getPodcasts: async (params = {}) => {
    const res = await fetch(`${API_BASE}/podcasts${buildQuery(params)}`);
    return res.json();
  },

  getPodcast: async (id) => {
    const res = await fetch(`${API_BASE}/podcasts/${id}`);
    return res.json();
  },

  createPodcast: async (formData) => {
    const token = localStorage.getItem('skouted_token');
    const res = await fetch(`${API_BASE}/podcasts`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData
    });
    return res.json();
  },

  updatePodcast: async (id, formData) => {
    const token = localStorage.getItem('skouted_token');
    const res = await fetch(`${API_BASE}/podcasts/${id}`, {
      method: 'PUT',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData
    });
    return res.json();
  },

  deletePodcast: async (id) => {
    const res = await fetch(`${API_BASE}/podcasts/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
    return res.json();
  },

  // Sponsors Endpoints
  getSponsors: async () => {
    const res = await fetch(`${API_BASE}/sponsors`);
    return res.json();
  },

  getAllSponsors: async () => {
    const res = await fetch(`${API_BASE}/sponsors/all`, {
      headers: getAuthHeaders()
    });
    return res.json();
  },

  createSponsor: async (formData) => {
    const token = localStorage.getItem('skouted_token');
    const res = await fetch(`${API_BASE}/sponsors`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData
    });
    return res.json();
  },

  updateSponsor: async (id, formData) => {
    const token = localStorage.getItem('skouted_token');
    const res = await fetch(`${API_BASE}/sponsors/${id}`, {
      method: 'PUT',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData
    });
    return res.json();
  },

  deleteSponsor: async (id) => {
    const res = await fetch(`${API_BASE}/sponsors/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
    return res.json();
  },

  // =========================================================================
  // Gallery Endpoints
  // =========================================================================
  getGalleryItems: async (params = {}) => {
    const res = await fetch(`${API_BASE}/gallery${buildQuery(params)}`);
    return res.json();
  },

  getGalleryItem: async (id) => {
    const res = await fetch(`${API_BASE}/gallery/${id}`);
    return res.json();
  },

  likeGalleryItem: async (id) => {
    const res = await fetch(`${API_BASE}/gallery/${id}/like`, {
      method: 'POST'
    });
    return res.json();
  },

  // =========================================================================
  // Admin Centralized Media & Overview Stats
  // =========================================================================
  getAdminStatsOverview: async () => {
    const res = await fetch(`${API_BASE}/admin/stats/overview`, {
      headers: getAuthHeaders()
    });
    return res.json();
  },

  getAdminMedia: async (params = {}) => {
    const res = await fetch(`${API_BASE}/admin/media${buildQuery(params)}`, {
      headers: getAuthHeaders()
    });
    return res.json();
  },

  createAdminMedia: async (formData) => {
    const token = localStorage.getItem('skouted_token');
    const res = await fetch(`${API_BASE}/admin/media`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData
    });
    return res.json();
  },

  updateAdminMedia: async (id, payload) => {
    const res = await fetch(`${API_BASE}/admin/media/${id}`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload)
    });
    return res.json();
  },

  togglePublishMedia: async (id) => {
    const res = await fetch(`${API_BASE}/admin/media/${id}/toggle-publish`, {
      method: 'PATCH',
      headers: getAuthHeaders()
    });
    return res.json();
  },

  deleteAdminMedia: async (id) => {
    const res = await fetch(`${API_BASE}/admin/media/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
    return res.json();
  },

  bulkDeleteAdminMedia: async (ids) => {
    const res = await fetch(`${API_BASE}/admin/media/bulk-delete`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ ids })
    });
    return res.json();
  },

  // -------------------------------------------------------------
  // Automated Social Media Feed Engine (YouTube, IG, FB)
  // -------------------------------------------------------------
  getSocialPosts: async (params = {}) => {
    const res = await fetch(`${API_BASE}/social/posts${buildQuery(params)}`);
    return res.json();
  },

  syncYouTubeSocial: async () => {
    const res = await fetch(`${API_BASE}/social/sync-youtube`, {
      method: 'POST',
      headers: getAuthHeaders()
    });
    return res.json();
  },

  curateSocialPost: async (payload) => {
    const res = await fetch(`${API_BASE}/social/curate`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload)
    });
    return res.json();
  },

  getLiveStream: async (refresh = false) => {
    const res = await fetch(`${API_BASE}/social/live${refresh ? '?refresh=true' : ''}`);
    return res.json();
  },

  updateLiveStream: async (payload) => {
    const res = await fetch(`${API_BASE}/social/live`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload)
    });
    return res.json();
  },

  deleteSocialPost: async (id) => {
    const res = await fetch(`${API_BASE}/social/posts/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
    return res.json();
  },

  togglePinSocialPost: async (id) => {
    const res = await fetch(`${API_BASE}/social/posts/${id}/pin`, {
      method: 'PATCH',
      headers: getAuthHeaders()
    });
    return res.json();
  }
};


