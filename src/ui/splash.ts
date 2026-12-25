import { h, logoIcon, prefersReducedMotion } from '../core/dom';
import { state } from '../core/settings';

let splashEl: HTMLElement | null = null;
let active = false;
let settling = false;
let settleMs = 200;
let hardTimer: ReturnType<typeof setTimeout> | 0 = 0;
let dclTimer: ReturnType<typeof setTimeout> | 0 = 0;
let settleTimer: ReturnType<typeof setTimeout> | 0 = 0;
let rootObserver: MutationObserver | null = null;

export const isSplashActive = (): boolean => active;

export function dismissBootSplash(): void {
  if (!active && !splashEl) return;
  active = false;
  settling = false;
  if (hardTimer) {
    clearTimeout(hardTimer);
    hardTimer = 0;
  }
  if (dclTimer) {
    clearTimeout(dclTimer);
    dclTimer = 0;
  }
  if (settleTimer) {
    clearTimeout(settleTimer);
    settleTimer = 0;
  }
  if (rootObserver) {
    rootObserver.disconnect();
    rootObserver = null;
  }
  if (!splashEl) return;
  const el = splashEl;
  splashEl = null;
  if (!state.S.motion || prefersReducedMotion()) {
    el.remove();
    return;
  }
  el.classList.add('ytc-splash--out');
  setTimeout(() => el.remove(), 340);
}

export function maybeDismissBootSplash(ready: boolean): void {
  if (!ready || !active || settling) return;
  settling = true;
  settleTimer = setTimeout(() => {
    settleTimer = 0;
    requestAnimationFrame(() => dismissBootSplash());
  }, settleMs);
}

function showSplash(opts?: { hardMs?: number; dclMs?: number; settleMs?: number }): void {
  if (splashEl) {
    splashEl.remove();
    splashEl = null;
  }
  active = true;
  settling = false;
  settleMs = opts?.settleMs ?? 200;

  splashEl = h(
    'div',
    {
      class: 'ytc-splash',
      role: 'status',
      'aria-live': 'polite',
      'aria-label': 'Re-Tube is preparing the layout',
    },
    h(
      'div',
      { class: 'ytc-splash-card' },
      h(
        'div',
        { class: 'ytc-splash-head' },
        logoIcon(36),
        h('span', { class: 'ytc-splash-title' }, 'Re-Tube'),
      ),
      h(
        'div',
        { class: 'ytc-splash-status' },
        h('span', { class: 'ytc-splash-spinner', 'aria-hidden': 'true' }),
        h('span', { class: 'ytc-splash-sub' }, 'Preparing layout...'),
      ),
    ),
  );

  const attach = (): boolean => {
    if (!active || !splashEl) return true;
    const root = document.documentElement;
    if (!root) return false;
    if (!splashEl.isConnected) root.appendChild(splashEl);
    return true;
  };

  if (!attach()) {
    rootObserver = new MutationObserver(() => {
      if (attach() && rootObserver) {
        rootObserver.disconnect();
        rootObserver = null;
      }
    });
    rootObserver.observe(document, { childList: true });
  }

  hardTimer = setTimeout(dismissBootSplash, opts?.hardMs ?? 2200);

  const dclMs = opts?.dclMs ?? 0;
  if (dclMs > 0) {
    const armDcl = () => {
      if (!active || dclTimer) return;
      dclTimer = setTimeout(dismissBootSplash, dclMs);
    };
    if (document.readyState === 'loading') {
      window.addEventListener('DOMContentLoaded', armDcl, { once: true });
    } else {
      armDcl();
    }
  }
}

export function showBootSplash(): void {
  if (!state.S.bootSplash || document.readyState === 'complete' || active) return;
  showSplash({ hardMs: 1800, dclMs: 1400, settleMs: 160 });
}

export function showNavSplash(): void {
  if (!state.S.bootSplash || active) return;
  showSplash({ hardMs: 900, dclMs: 0, settleMs: 120 });
}
