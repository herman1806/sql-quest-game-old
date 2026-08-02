// ==================== SHARED AUTH UTILITIES ====================
// JWT-based auth — shared across the app's pages.

function getCurrentUser() {
    const token    = localStorage.getItem('token');
    const username = localStorage.getItem('username');
    if (!token || !username) return null;
    return { token, username, highScore: parseInt(localStorage.getItem('highScore') || '0', 10) };
}

function saveCurrentUser(user) {
    if (user) {
        if (user.token)     localStorage.setItem('token',     user.token);
        if (user.username)  localStorage.setItem('username',  user.username);
        if (user.highScore !== undefined) localStorage.setItem('highScore', user.highScore);
    } else {
        localStorage.removeItem('token');
        localStorage.removeItem('username');
        localStorage.removeItem('highScore');
    }
}

function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('username');
    localStorage.removeItem('highScore');
    window.location.href = '/login/index.html';
}

function updateAuthUI() {
    const user      = getCurrentUser();
    const userInfo  = document.getElementById('userInfo');
    const guestInfo = document.getElementById('guestInfo');
    const usernameEl  = document.getElementById('headerUsername');
    const highScoreEl = document.getElementById('headerHighScore');

    if (user) {
        if (userInfo)    userInfo.style.display  = 'flex';
        if (guestInfo)   guestInfo.style.display = 'none';
        if (usernameEl)  usernameEl.textContent  = user.username;
        if (highScoreEl) highScoreEl.textContent = user.highScore;
    } else {
        if (userInfo)  userInfo.style.display  = 'none';
        if (guestInfo) guestInfo.style.display = 'flex';
    }
}
