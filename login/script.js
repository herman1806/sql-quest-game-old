//LOGIN / REGISTER
//Calls the backend API, stores JWT, then redirects to dashboard.

//Helpers
function showAuthError(formId, msg) {
    const el = document.getElementById(
        formId === 'loginForm' ? 'loginError' : 'registerError'
    );
    if (!el) return;
    el.textContent = msg;
    el.style.display = 'block';
}

function clearAuthError(formId) {
    const el = document.getElementById(
        formId === 'loginForm' ? 'loginError' : 'registerError'
    );
    if (el) { el.textContent = ''; el.style.display = 'none'; }
}

function setLoading(btnId, loading) {
    const btn = document.getElementById(btnId);
    if (!btn) return;
    btn.disabled = loading;
    btn.textContent = loading
        ? (btnId === 'loginBtn' ? 'Logging in…' : 'Registering…')
        : (btnId === 'loginBtn' ? 'Login'        : 'Register');
}

//API call
async function apiAuth(endpoint, body) {
    const res  = await fetch(`/api/auth/${endpoint}`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify(body),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Request failed.');
    return data;
}

//Register
async function register() {
    const username        = document.getElementById('registerUsername').value.trim();
    const password        = document.getElementById('registerPassword').value;
    const confirmPassword = document.getElementById('registerConfirmPassword').value;

    clearAuthError('registerForm');

    if (!username || !password) {
        return showAuthError('registerForm', 'Please fill in all fields.');
    }
    if (username.length < CONFIG.MIN_USERNAME_LENGTH || username.length > CONFIG.MAX_USERNAME_LENGTH) {
        return showAuthError('registerForm', `Username must be ${CONFIG.MIN_USERNAME_LENGTH}–${CONFIG.MAX_USERNAME_LENGTH} characters.`);
    }
    if (!CONFIG.USERNAME_PATTERN.test(username)) {
        return showAuthError('registerForm', 'Username may only contain letters, numbers, and underscores.');
    }
    if (password !== confirmPassword) {
        return showAuthError('registerForm', 'Passwords do not match.');
    }
    if (password.length < CONFIG.MIN_PASSWORD_LENGTH) {
        return showAuthError('registerForm', `Password must be at least ${CONFIG.MIN_PASSWORD_LENGTH} characters.`);
    }

    setLoading('registerBtn', true);
    try {
        const data = await apiAuth('register', { username, password });
        localStorage.setItem('token',    data.token);
        localStorage.setItem('username', data.username);
        window.location.href = '/dashboard/dashboard.html';
    } catch (err) {
        showAuthError('registerForm', err.message);
    } finally {
        setLoading('registerBtn', false);
    }
}

//Login
async function login() {
    const username = document.getElementById('loginUsername').value.trim();
    const password = document.getElementById('loginPassword').value;

    clearAuthError('loginForm');

    if (!username || !password) {
        return showAuthError('loginForm', 'Please fill in all fields.');
    }

    setLoading('loginBtn', true);
    try {
        const data = await apiAuth('login', { username, password });
        localStorage.setItem('token',    data.token);
        localStorage.setItem('username', data.username);
        if (data.highScore !== undefined) {
            localStorage.setItem('highScore', data.highScore);
        }
        window.location.href = '/dashboard/dashboard.html';
    } catch (err) {
        showAuthError('loginForm', err.message);
    } finally {
        setLoading('loginBtn', false);
    }
}

//Guest play
function playAsGuest() {
    localStorage.removeItem('token');
    localStorage.removeItem('username');
    localStorage.removeItem('highScore');
    window.location.href = '/dashboard/dashboard.html';
}

//Form switching
function showLogin() {
    document.getElementById('loginForm').style.display    = 'block';
    document.getElementById('registerForm').style.display = 'none';
    clearAuthError('loginForm');
    clearAuthError('registerForm');
}

function showRegister() {
    document.getElementById('loginForm').style.display    = 'none';
    document.getElementById('registerForm').style.display = 'block';
    clearAuthError('loginForm');
    clearAuthError('registerForm');
}

//Boot
document.addEventListener('DOMContentLoaded', () => {
    // Already logged in — skip straight to dashboard
    if (localStorage.getItem('token')) {
        window.location.href = '/dashboard/dashboard.html';
        return;
    }
    showLogin();
});
