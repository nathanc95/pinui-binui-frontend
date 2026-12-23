const BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');
const TOKEN_KEY = 'pinui_jwt';

export class ApiError extends Error {
  constructor(status, body) {
    super(body?.error || 'Request failed');
    this.status = status;
    this.code = body?.code || 'NETWORK';
    this.details = body?.details;
  }
}

export const tokenStorage = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

let onSessionExpired = () => {};
export const setSessionExpiredHandler = (fn) => { onSessionExpired = fn; };

let running = 0;
let lastAnswer = 0;
/** Resolves once no request has been running for a moment, or after `limit` ms. */
export async function settled(limit = 5000, quiet = 60) {
  const start = Date.now();
  while (Date.now() - start < limit && (running || Date.now() - Math.max(start, lastAnswer) < quiet)) {
    await new Promise((resolve) => { setTimeout(resolve, 20); });
  }
}

async function call(...args) {
  running += 1;
  try {
    return await request(...args);
  } finally {
    running -= 1;
    lastAnswer = Date.now();
  }
}

async function request(method, path, { body, query } = {}) {
  const params = new URLSearchParams(Object.entries(query ?? {}).filter(([, v]) => v !== '' && v != null));
  const token = tokenStorage.get();
  let res;
  try {
    res = await fetch(`${BASE}/api${path}${params.size ? `?${params}` : ''}`, {
      method,
      headers: {
        ...(body && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body && JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0);
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const error = new ApiError(res.status, data);
    if (error.code === 'UNAUTHENTICATED') onSessionExpired();
    throw error;
  }
  return data;
}

const id = encodeURIComponent;

export const authApi = {
  login: (body) => call('POST', '/auth/login', { body }),
  register: (body) => call('POST', '/auth/register', { body }),
  google: (credential) => call('POST', '/auth/google', { body: { credential } }),
  forgotPassword: (email) => call('POST', '/auth/forgot-password', { body: { email } }),
  resetPassword: (body) => call('POST', '/auth/reset-password', { body }),
  me: () => call('GET', '/auth/me'),
};

export const investmentApi = {
  config: () => call('GET', '/investments/config'),
  list: (query) => call('GET', '/investments/opportunities', { query }),
  projects: (query) => call('GET', '/investments/projects', { query }),
  project: (complexId) => call('GET', `/investments/projects/${id(complexId)}`),
  complexes: (query) => call('GET', '/investments/complexes', { query }),
  complex: (complexId) => call('GET', `/investments/complexes/${id(complexId)}`),
  contactAboutProject: (complexId, body) => call('POST', `/investments/projects/${id(complexId)}/contact`, { body }),
  emailBudget: (body) => call('POST', '/investments/budget', { body }),
  cities: () => call('GET', '/investments/cities'),
  listings: (query) => call('GET', '/investments/listings', { query }),
  helpToFind: (body) => call('POST', '/investments/listings/help', { body }),
  articles: () => call('GET', '/investments/articles'),
  article: (slug) => call('GET', `/investments/articles/${encodeURIComponent(slug)}`),
  page: (slug) => call('GET', `/investments/pages/${id(slug)}`),
  city: (key) => call('GET', `/investments/cities/${id(key)}`),
  visit: (body) => call('POST', '/investments/visit', { body }),
  follow: (body) => call('POST', '/investments/follow', { body }),
  alerts: (code) => call('POST', '/investments/alerts', { body: { code } }),
  confirmAlerts: (code) => call('POST', '/investments/alerts/confirm', { body: { code } }),
  stopAlert: (code, key) => call('POST', '/investments/alerts/stop', { body: { code, key } }),
  emailEstimate: (body) => call('POST', '/investments/estimate', { body }),
  preview: (dealId) => call('GET', `/investments/opportunities/${id(dealId)}/preview`),
  dossier: (dealId) => call('GET', `/investments/opportunities/${id(dealId)}`),
  acceptWaiver: (body) => call('POST', '/investments/waiver', { body }),
  requestDossier: (dealId, body) => call('POST', `/investments/opportunities/${id(dealId)}/request-dossier`, { body }),
};

export const adminApi = {
  listOpportunities: (query) => call('GET', '/admin/opportunities', { query }),
  getOpportunity: (dealId) => call('GET', `/admin/opportunities/${id(dealId)}`),
  createOpportunity: (body) => call('POST', '/admin/opportunities', { body }),
  updateOpportunity: (dealId, body) => call('PUT', `/admin/opportunities/${id(dealId)}`, { body }),
  archiveOpportunity: (dealId) => call('DELETE', `/admin/opportunities/${id(dealId)}`),
  previewScore: (body) => call('POST', '/admin/opportunities/score-preview', { body }),
  searchComplexes: (query) => call('GET', '/admin/complexes', { query }),
  setStatusOverride: (complexId, status) => call('PUT', `/admin/complexes/${id(complexId)}/status-override`, { body: { status } }),
  startSync: () => call('POST', '/admin/sync'),
  syncStatus: () => call('GET', '/admin/sync'),
  listInvestors: () => call('GET', '/admin/investors'),
  setMembership: (email, isMember) => call('PUT', `/admin/investors/${id(email)}`, { body: { isMember } }),
  listLeads: () => call('GET', '/admin/leads'),
};
