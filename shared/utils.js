// ==================== SHARED UTILITIES ====================

/**
 * Normalises a SQL string for comparison:
 * lowercase + collapse whitespace + trim.
 * Extracted here so shared modules don't duplicate it.
 */
function normalizeSQL(sql) {
    return sql.toLowerCase().replace(/\s+/g, ' ').trim();
}

/**
 * Hash a string using the Web Crypto API (SHA-256).
 * Returns a hex string. Async.
 */
async function hashPassword(password) {
    const encoder = new TextEncoder();
    const data = encoder.encode(password);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Show an inline error message inside a form.
 * Looks for an element with class "auth-error" inside `containerId`,
 * or creates one if missing.
 */
function showAuthError(containerId, message) {
    const container = document.getElementById(containerId);
    if (!container) return;
    let errEl = container.querySelector('.auth-error');
    if (!errEl) {
        errEl = document.createElement('div');
        errEl.className = 'auth-error';
        // Insert before the submit button
        const btn = container.querySelector('button');
        container.insertBefore(errEl, btn);
    }
    errEl.textContent = message;
    errEl.style.display = 'block';
}
 
/**
 * Clear any displayed auth error inside a container.
 */
function clearAuthError(containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;
    const errEl = container.querySelector('.auth-error');
    if (errEl) errEl.style.display = 'none';
}
