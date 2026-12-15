const API_BASE = import.meta.env.VITE_API_URL || '/api';
const TOKEN_KEY = 'sweety_token';

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

/**
 * Reusable fetch wrapper that attaches the JWT token and surfaces API error messages.
 */
async function apiFetch(path, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(data.error || 'Something went wrong. Please try again.');
  }
  return data;
}

export const authApi = {
  register: (payload) =>
    apiFetch('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload) =>
    apiFetch('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  me: () => apiFetch('/auth/me'),
};

export const readingsApi = {
  list: ({ page = 1, limit = 20, date } = {}) => {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (date) params.set('date', date);
    return apiFetch(`/readings?${params.toString()}`);
  },
  create: (payload) =>
    apiFetch('/readings', { method: 'POST', body: JSON.stringify(payload) }),
  update: (id, payload) =>
    apiFetch(`/readings/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  remove: (id) => apiFetch(`/readings/${id}`, { method: 'DELETE' }),
};

export const reportsApi = {
  getByDate: (date) => apiFetch(`/reports?date=${encodeURIComponent(date)}`),
};

