// ==================== CLICK ANIMATIONS ====================
// Adds ripple + micro-interaction effects to all clickable elements

(function () {

  // ── Ripple effect ──────────────────────────────────────────
  function createRipple(e, el) {
    const existing = el.querySelector('.ripple');
    if (existing) existing.remove();

    const rect   = el.getBoundingClientRect();
    const size   = Math.max(rect.width, rect.height) * 2;
    const x      = (e.clientX - rect.left) - size / 2;
    const y      = (e.clientY - rect.top)  - size / 2;

    const ripple = document.createElement('span');
    ripple.classList.add('ripple');
    ripple.style.cssText = `
      width:${size}px; height:${size}px;
      left:${x}px; top:${y}px;
    `;

    el.appendChild(ripple);
    ripple.addEventListener('animationend', () => ripple.remove());
  }

  // ── Press-scale effect ─────────────────────────────────────
  function addPressEffect(el) {
    el.addEventListener('mousedown', () => el.classList.add('btn-pressed'));
    el.addEventListener('mouseup',   () => el.classList.remove('btn-pressed'));
    el.addEventListener('mouseleave',() => el.classList.remove('btn-pressed'));
    // touch
    el.addEventListener('touchstart', () => el.classList.add('btn-pressed'), { passive: true });
    el.addEventListener('touchend',   () => el.classList.remove('btn-pressed'), { passive: true });
  }

  // ── Attach to a single element ─────────────────────────────
  function attachTo(el) {
    if (el.dataset.animAttached) return;
    el.dataset.animAttached = '1';

    // Give it ripple positioning context
    const pos = getComputedStyle(el).position;
    if (pos === 'static') el.style.position = 'relative';
    el.style.overflow = 'hidden';

    el.addEventListener('click', (e) => createRipple(e, el));
    addPressEffect(el);
  }

  // ── Selectors that should get the effect ──────────────────
  const SELECTORS = [
    '.btn',
    '.btn-primary',
    '.btn-small',
    '.btn-large',
    '.btn-hint',
    '.btn-clear',
    '.btn-chatbot',
    '.btn-close',
    '.btn-logout',
    '.diff-btn',
    '.suggestion-btn',
    '.feature-clickable',
    '.auth-switch a',
    '.back-btn',
  ].join(',');

  // ── Attach on load ─────────────────────────────────────────
  function attachAll() {
    document.querySelectorAll(SELECTORS).forEach(attachTo);
  }

  // ── Re-attach when DOM mutates (modals, dynamic content) ──
  const observer = new MutationObserver(() => attachAll());
  observer.observe(document.body, { childList: true, subtree: true });

  document.addEventListener('DOMContentLoaded', attachAll);

  // ── SQL editor "submit" shake if empty ────────────────────
  document.addEventListener('DOMContentLoaded', () => {
    const origSubmit = window.submitAnswer;
    if (typeof origSubmit === 'function') {
      window.submitAnswer = function () {
        const editor = document.getElementById('sqlEditor');
        if (editor && !editor.value.trim()) {
          editor.classList.add('shake');
          editor.addEventListener('animationend', () => editor.classList.remove('shake'), { once: true });
          return;
        }
        origSubmit.apply(this, arguments);
      };
    }
  });

})();
