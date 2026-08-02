// ============================================================
//  dashboard/api-client.js — Centralized API communication
//  All fetch calls to the backend go through this file.
// ============================================================

const API_BASE = '/api';

/* ---------- Helpers ---------- */
function getToken() {
  return localStorage.getItem('token') || '';
}

function authHeaders() {
  return {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${getToken()}`
  };
}

async function apiFetch(path, options = {}) {
  try {
    const res = await fetch(API_BASE + path, {
      headers: authHeaders(),
      ...options
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'API error');
    return data;
  } catch (err) {
    console.error(`[API] ${path}:`, err.message);
    throw err;
  }
}

/* ---------- Auth endpoints ---------- */
const AuthAPI = {
  login:    (username, password) => apiFetch('/auth/login',    { method: 'POST', body: JSON.stringify({ username, password }) }),
  register: (username, password) => apiFetch('/auth/register', { method: 'POST', body: JSON.stringify({ username, password }) }),
  logout:   ()                   => apiFetch('/auth/logout',   { method: 'POST' }),
};

/* ---------- Game endpoints ---------- */
const GameAPI = {
  getQuestions: (difficulty)   => apiFetch(`/questions?difficulty=${difficulty}`),
  submitScore:  (score, stats) => apiFetch('/sessions', { method: 'POST', body: JSON.stringify({ score, ...stats }) }),
};

/* ---------- Leaderboard endpoints ---------- */
const LeaderboardAPI = {
  getAll: () => apiFetch('/leaderboard'),
};

/* ---------- Dashboard endpoints ---------- */
const DashboardAPI = {
  getStats: () => apiFetch('/dashboard/stats'),
};
