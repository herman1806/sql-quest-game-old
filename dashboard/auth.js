// ============================================================
//  dashboard/auth.js — Session guard & user state
// ============================================================

const Session = {
  get token()     { return localStorage.getItem('token'); },
  get username()  { return localStorage.getItem('username') || 'Guest'; },
  get highScore() { return parseInt(localStorage.getItem('highScore') || '0', 10); },
  get isGuest()   { return !localStorage.getItem('token'); },

  set(token, username, highScore) {
    localStorage.setItem('token', token);
    localStorage.setItem('username', username);
    if (highScore !== undefined) localStorage.setItem('highScore', highScore);
  },

  clear() {
    localStorage.removeItem('token');
    localStorage.removeItem('username');
    localStorage.removeItem('highScore');
  }
};

/* Auth guard — guests allowed through */
function requireAuth() {}

/* Strict guard */
function requireAuthStrict() {
  if (Session.isGuest) {
    window.location.href = '/login/index.html';
  }
}

/* Populate header user info */
function initUserHeader() {
  const userInfo   = document.getElementById('userInfo');
  const guestInfo  = document.getElementById('guestInfo');
  const usernameEl = document.getElementById('headerUsername');
  const hsEl       = document.getElementById('headerHighScore');

  if (!Session.isGuest) {
    if (userInfo)   { userInfo.style.display  = 'flex'; }
    if (guestInfo)  { guestInfo.style.display = 'none'; }
    if (usernameEl) usernameEl.textContent = Session.username;
    if (hsEl)       hsEl.textContent       = Session.highScore;
  } else {
    if (userInfo)  { userInfo.style.display  = 'none'; }
    if (guestInfo) { guestInfo.style.display = 'flex'; }
  }
}

/* Update high score display and localStorage after a game */
function updateSessionHighScore(newScore) {
  if (Session.isGuest) return;
  if (newScore > Session.highScore) {
    localStorage.setItem('highScore', newScore);
    const hsEl = document.getElementById('headerHighScore');
    if (hsEl) hsEl.textContent = newScore;
  }
}

/* Logout */
function logout() {
  Session.clear();
  window.location.href = '/login/index.html';
}

/* Auto-init on load */
document.addEventListener('DOMContentLoaded', initUserHeader);
