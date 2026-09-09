import request from './client';

export const authApi = {
  config: () => request('/auth/config'),
  me: () => request('/auth/me'),
  loginGoogle: (credential) => request('/auth/google', { method: 'POST', body: { credential } }),
  loginDev: (payload) => request('/auth/dev', { method: 'POST', body: payload }),
  logout: () => request('/auth/logout', { method: 'POST' }),
  updateProfile: (payload) => request('/auth/me', { method: 'PATCH', body: payload }),
};

export const publicApi = {
  stats: () => request('/stats'),
  impactRules: () => request('/impact-rules'),
  media: (query = '') => request(`/media${query}`),
  reports: () => request('/reports'),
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
  campaignOverview: (slug) => request(`/admin/campaigns/${slug}/overview`),
  contributions: (query = '') => request(`/admin/contributions${query}`),
  contributionAction: (id, body) => request(`/admin/contributions/${id}`, { method: 'PATCH', body }),
  students: (query = '') => request(`/admin/students${query}`),
  setRole: (id, role) => request(`/admin/students/${id}/role`, { method: 'PATCH', body: { role } }),
  impactRecords: (query = '') => request(`/admin/impact-records${query}`),
  recognitions: () => request('/admin/recognitions'),
  awardRecognition: (body) => request('/admin/recognitions', { method: 'POST', body }),
  auditLogs: (limit = 50) => request(`/admin/audit-logs?limit=${limit}`),
  stats: () => request('/admin/stats'),
  updateStats: (body) => request('/admin/stats', { method: 'PATCH', body }),
};
