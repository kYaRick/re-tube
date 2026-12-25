import { h, icon } from '../core/dom';
import { isWatch, state } from '../core/settings';

const TAB_Y_KEY = 'ytc:guide-tab-y';
const MIN_TOP_PX = 84;
const BOTTOM_PAD_PX = 48;
const DRAG_THRESHOLD_PX = 5;

let tabBtn: HTMLButtonElement | null = null;
let installed = false;
let bypassGuideClick = false;
let currentRatio = loadTabRatio();
let draggingPointer: number | null = null;
let startY = 0;
let startTop = 0;
let moved = false;
let suppressNextClick = false;
let anchorTimer: ReturnType<typeof setTimeout> | 0 = 0;

function loadTabRatio(): number {
  try {
    const parsed = Number.parseFloat(localStorage.getItem(TAB_Y_KEY) || '');
    if (Number.isFinite(parsed)) return Math.min(0.92, Math.max(0.08, parsed));
  } catch {
    /* storage blocked */
  }
  return 0.5;
}

function saveTabRatio(ratio: number): void {
  try {
    localStorage.setItem(TAB_Y_KEY, ratio.toFixed(4));
  } catch {
    /* storage full or blocked */
  }
}

function clampTabY(px: number): number {
  let minTop = MIN_TOP_PX;
  let maxTop = Math.max(MIN_TOP_PX, window.innerHeight - BOTTOM_PAD_PX);
  if (isGuideOpen()) {
    const card = document.querySelector<HTMLElement>('tp-yt-app-drawer#guide ytd-guide-renderer');
    const rect = card?.getBoundingClientRect();
    if (rect && rect.height > 80) {
      minTop = Math.max(MIN_TOP_PX, Math.round(rect.top) + 34);
      maxTop = Math.max(minTop, Math.round(rect.bottom) - 34);
    }
  }
  return Math.min(maxTop, Math.max(minTop, Math.round(px)));
}

function applyTabY(px?: number): void {
  if (!tabBtn) return;
  const y = clampTabY(px ?? currentRatio * window.innerHeight);
  tabBtn.style.top = `${y}px`;
}

function isGuideOpen(): boolean {
  return document.documentElement.classList.contains('ytc-guide-open');
}

function syncTabAnchor(): void {
  const root = document.documentElement;
  if (!isGuideOpen() || !tabBtn) {
    root.style.removeProperty('--ytc-guide-right');
    applyTabY();
    return;
  }
  const card = document.querySelector<HTMLElement>('tp-yt-app-drawer#guide ytd-guide-renderer');
  const rect = card?.getBoundingClientRect();
  if (rect && rect.width > 80 && rect.right > 100) {
    root.style.setProperty('--ytc-guide-right', `${Math.round(rect.right) - 1}px`);
  }
  applyTabY();
}

function ensureGuideStamped(): void {
  const drawer = document.querySelector<HTMLElement>('tp-yt-app-drawer#guide');
  if (!drawer || drawer.querySelector('ytd-guide-entry-renderer')) return;
  const btn = document.querySelector<HTMLElement>('ytd-masthead #guide-button button, #guide-button button');
  bypassGuideClick = true;
  try {
    if (btn) btn.click();
    else if (typeof (drawer as any).open === 'function') (drawer as any).open();
  } finally {
    bypassGuideClick = false;
  }
}

function setGuideOpen(open: boolean): void {
  const next = !!state.S.collapsibleGuide && !isWatch() && open;
  if (next) ensureGuideStamped();
  document.documentElement.classList.toggle('ytc-guide-open', next);
  tabBtn?.setAttribute('aria-expanded', String(next));
  if (anchorTimer) {
    clearTimeout(anchorTimer);
    anchorTimer = 0;
  }
  requestAnimationFrame(syncTabAnchor);
  if (next) anchorTimer = setTimeout(syncTabAnchor, 240);
}

export function ensureGuideTab(): void {
  if (!state.S.collapsibleGuide || isWatch() || !document.body) {
    tabBtn?.remove();
    tabBtn = null;
    setGuideOpen(false);
    return;
  }
  if (tabBtn?.isConnected) return;

  tabBtn = h(
    'button',
    {
      type: 'button',
      class: 'ytc-guide-tab',
      'aria-label': 'Toggle sidebar',
      'aria-expanded': String(isGuideOpen()),
      title: 'Sidebar (click to toggle, drag to move)',
    },
    h('span', { class: 'ytc-guide-tab-icon', 'aria-hidden': 'true' }, icon('chevronRight', 16)),
  ) as HTMLButtonElement;

  tabBtn.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || !tabBtn) return;
    draggingPointer = e.pointerId;
    startY = e.clientY;
    startTop = tabBtn.getBoundingClientRect().top + tabBtn.offsetHeight / 2;
    moved = false;
    tabBtn.setPointerCapture?.(e.pointerId);
  });

  tabBtn.addEventListener('pointermove', (e) => {
    if (e.pointerId !== draggingPointer || !tabBtn) return;
    const dy = e.clientY - startY;
    if (!moved && Math.abs(dy) > DRAG_THRESHOLD_PX) {
      moved = true;
      tabBtn.classList.add('ytc-guide-tab--dragging');
    }
    if (!moved) return;
    const y = clampTabY(startTop + dy);
    currentRatio = y / Math.max(1, window.innerHeight);
    tabBtn.style.top = `${y}px`;
  });

  const endDrag = (e: PointerEvent) => {
    if (e.pointerId !== draggingPointer || !tabBtn) return;
    draggingPointer = null;
    tabBtn.classList.remove('ytc-guide-tab--dragging');
    if (tabBtn.hasPointerCapture?.(e.pointerId)) tabBtn.releasePointerCapture(e.pointerId);
    if (moved) {
      saveTabRatio(currentRatio);
      suppressNextClick = true;
    }
    moved = false;
  };

  tabBtn.addEventListener('pointerup', endDrag);
  tabBtn.addEventListener('pointercancel', endDrag);

  tabBtn.addEventListener('click', () => {
    if (suppressNextClick) {
      suppressNextClick = false;
      return;
    }
    setGuideOpen(!isGuideOpen());
  });

  applyTabY();
  document.body.append(tabBtn);
}

export function installCollapsibleGuide(): void {
  if (installed) return;
  installed = true;

  document.addEventListener(
    'click',
    (e) => {
      if (!state.S.collapsibleGuide || isWatch() || bypassGuideClick) return;
      const target = e.target as Element | null;
      if (!target?.closest('#guide-button')) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      setGuideOpen(!isGuideOpen());
    },
    true,
  );

  document.addEventListener('pointerdown', (e) => {
    if (!isGuideOpen()) return;
    const target = e.target as Element | null;
    if (
      target?.closest(
        'tp-yt-app-drawer#guide #contentContainer, .ytc-guide-tab, #guide-button, .ytc-chan-modal',
      )
    ) {
      return;
    }
    setGuideOpen(false);
  });

  document.addEventListener('click', (e) => {
    if (!isGuideOpen()) return;
    const target = e.target as Element | null;
    const link = target?.closest('tp-yt-app-drawer#guide a[href]');
    if (!link) return;
    if (link.closest('#expander-item, #collapser-item, ytd-guide-collapsible-entry-renderer')) return;
    setGuideOpen(false);
  });

  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !isGuideOpen()) return;
    const root = document.documentElement;
    if (
      root.classList.contains('ytc-panel-open') ||
      root.classList.contains('ytc-channels-open') ||
      document.querySelector('.ytc-cmd-root')
    ) {
      return;
    }
    e.preventDefault();
    setGuideOpen(false);
  });

  window.addEventListener('resize', () => {
    if (tabBtn?.isConnected) syncTabAnchor();
  });

  window.addEventListener('yt-navigate-finish', () => {
    setGuideOpen(false);
    ensureGuideTab();
  });
}
