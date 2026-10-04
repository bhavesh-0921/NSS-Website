import request from './client';

export const authApi = {
  config: () => request('/auth/config'),
  me: () => request('/auth/me'),
  loginGoogle: (credential) => request('/auth/google', { method: 'POST', body: { credential } }),
  loginSupabase: (accessToken) => request('/auth/supabase', { method: 'POST', body: { accessToken } }),
  loginDev: (payload) => request('/auth/dev', { method: 'POST', body: payload }),
  logout: () => request('/auth/logout', { method: 'POST' }),
  updateProfile: (payload) => request('/auth/me', { method: 'PATCH', body: payload }),
};

export const publicApi = {
  stats: () => request('/stats'),
  impactRules: () => request('/impact-rules'),
  media: (query = '') => request(`/media${query}`),
  reports: () => request('/reports'),
  site: () => request('/site'),
};

export const eventsApi = {
  list: (query = '') => request(`/events${query}`),
  detail: (slug) => request(`/events/${slug}`),
  register: (slug, body = {}) => request(`/events/${slug}/register`, { method: 'POST', body }),
  cancel: (slug) => request(`/events/${slug}/register`, { method: 'DELETE' }),
};

export const studentApi = {
  overview: () => request('/student/overview'),
  registrations: () => request('/student/registrations'),
  impact: () => request('/student/impact'),
  achievements: () => request('/student/achievements'),
  contributions: () => request('/student/contributions'),
};

export const campaignApi = {
  list: () => request('/campaigns'),
  detail: (slug) => request(`/campaigns/${slug}`),
  contribute: (slug, body) => request(`/campaigns/${slug}/contribution`, { method: 'POST', body }),
  my: (slug) => request(`/campaigns/${slug}/my`),
  confirmPayment: (id, body) => request(`/contributions/${id}/payment`, { method: 'POST', body }),
};

/**
 * AAYANSH'26 public donation drive. No sign-in — the donor's own details on the
 * form are the record, and their reference + mobile are the key to check status.
 */
export const donationApi = {
  config: (slug) => request(`/donations/${slug}/config`),
  pledge: (slug, body) => request(`/donations/${slug}/pledge`, { method: 'POST', body }),
  confirmPayment: (slug, reference, body) =>
    request(`/donations/${slug}/pledge/${reference}/payment`, { method: 'POST', body }),
  track: (slug, reference, mobile) =>
    request(`/donations/${slug}/pledge/${reference}?mobile=${encodeURIComponent(mobile)}`),
};

export const leaderboardApi = {
  get: (range = 'overall') => request(`/leaderboard?range=${range}`),
};

export const adminApi = {
  overview: () => request('/admin/overview'),
  events: () => request('/admin/events'),
  createEvent: (body) => request('/admin/events', { method: 'POST', body }),
  updateEvent: (id, body) => request(`/admin/events/${id}`, { method: 'PATCH', body }),
  deleteEvent: (id) => request(`/admin/events/${id}`, { method: 'DELETE' }),
  eventRegistrations: (id) => request(`/admin/events/${id}/registrations`),
  updateRegistration: (id, body) => request(`/admin/registrations/${id}`, { method: 'PATCH', body }),
  bulkVerify: (eventId, emails) =>
    request(`/admin/events/${eventId}/verify-attendance`, { method: 'POST', body: { presentEmails: emails } }),
  campaigns: () => request('/admin/campaigns'),
  createCampaign: (body) => request('/admin/campaigns', { method: 'POST', body }),
  updateCampaign: (id, body) => request(`/admin/campaigns/${id}`, { method: 'PATCH', body }),
  campaignOverview: (slug) => request(`/admin/campaigns/${slug}/overview`),
  contributions: (query = '') => request(`/admin/contributions${query}`),
  contributionAction: (id, body) => request(`/admin/contributions/${id}`, { method: 'PATCH', body }),
  // AAYANSH'26 donation pipeline
  donations: (query = '') => request(`/admin/donations${query}`),
  donationAction: (id, body) => request(`/admin/donations/${id}`, { method: 'PATCH', body }),
  students: (query = '') => request(`/admin/students${query}`),
  setRole: (id, role) => request(`/admin/students/${id}/role`, { method: 'PATCH', body: { role } }),
  impactRecords: (query = '') => request(`/admin/impact-records${query}`),
  recognitions: () => request('/admin/recognitions'),
  awardRecognition: (body) => request('/admin/recognitions', { method: 'POST', body }),
  auditLogs: (limit = 50) => request(`/admin/audit-logs?limit=${limit}`),
  stats: () => request('/admin/stats'),
  updateStats: (body) => request('/admin/stats', { method: 'PATCH', body }),
  // photo gallery
  media: (query = '') => request(`/admin/media${query}`),
  createMedia: (body) => request('/admin/media', { method: 'POST', body }),
  updateMedia: (id, body) => request(`/admin/media/${id}`, { method: 'PATCH', body }),
  deleteMedia: (id) => request(`/admin/media/${id}`, { method: 'DELETE' }),
  // site content (hero slides, about, video, contact, footer links)
  site: () => request('/admin/site'),
  updateSite: (body) => request('/admin/site', { method: 'PATCH', body }),
  // report archive
  reports: () => request('/admin/reports'),
  createReport: (body) => request('/admin/reports', { method: 'POST', body }),
  updateReport: (id, body) => request(`/admin/reports/${id}`, { method: 'PATCH', body }),
  deleteReport: (id) => request(`/admin/reports/${id}`, { method: 'DELETE' }),
  // image upload → { imageUrl }
  uploadImage: (dataUrl, filename) =>
    request('/images', { method: 'POST', body: { dataUrl, filename } }),
};
