import { state } from './settings';

/**
 * Classic layout: experiment flag overrides.
 * Must run at document-start to prevent YouTube from initializing modern side rails or grid views.
 */

export const injectedAt: DocumentReadyState = document.readyState;
export const injectedLate: boolean = document.readyState !== 'loading';

export const FLAGS: readonly string[] = [
  'kevlar_watch_grid',
  'web_watch_eligible_to_switch_to_grid',
  'web_watch_enable_single_column_grid_view',
  'web_fixed_panel_watch_next_grid_swap',
  'web_live_chat_panel_watch_next_grid_swap',
  'web_watch_fixed_default_panels',
  'web_engagement_panel_show_description',
  'web_watch_move_summary_to_sd',
  'web_watch_hero_list',
  'web_watch_split_scroll',
  'web_watch_playlist_after_panels',
  'web_watch_video_details_hide_subtitle',
  'web_watch_video_details_single_line_title',
  'web_watch_video_details_transparent_background',
  'web_enable_top_right_watch_metadata',
  'web_enable_sd_ep_open_on_title_click',
  'web_enable_single_line_title_metadata',
  'web_comments_leave_behind_opens_panel',
  'web_side_rail_dismissible_panels',
  'web_side_rail_persistent_panels',
  'web_side_rail_hide_below_player_description',
  'web_side_rail_hide_live_chat_teaser',
  'web_side_rail_hide_youchat_action_button',
  'web_side_rail_number_shortcuts',
  'web_side_rail_with_border',
  'enable_web_side_rail',
  'kevlar_watch_hide_comments_while_panel_open',
  'disable_theater_mode',
];

const SIDE_RAIL_FLAG_RE = /^(?:enable_)?web_side_rail(?:_|$)/i;

function defineFalse(flags: Record<string, any>, name: string): void {
  try {
    Object.defineProperty(flags, name, {
      get: () => false,
      set: () => {},
      configurable: true,
      enumerable: true,
    });
  } catch {
    /* non-configurable, skip */
  }
}

export function lockFlags(flags: Record<string, any>, rescan = false): void {
  if (!flags || typeof flags !== 'object') return;
  const alreadyLocked = Boolean((flags as any).__ytcLocked);
  if (!alreadyLocked) {
    // Ambient mode (the glow around the player) is a GPU cost: the flag is locked off unless wanted
    const locked = state.S.ambientMode ? FLAGS : [...FLAGS, 'kevlar_watch_cinematics'];
    for (const name of locked) defineFalse(flags, name);
    try {
      Object.defineProperty(flags, '__ytcLocked', { value: true });
    } catch {
      /* non-extensible, skip */
    }
  }
  if (!alreadyLocked || rescan) {
    for (const key of Object.keys(flags)) {
      if (SIDE_RAIL_FLAG_RE.test(key) && typeof flags[key] === 'boolean') {
        defineFalse(flags, key);
      }
    }
  }
}

export function patchConfig(rescan = false): void {
  const win = window as any;
  for (const cfg of [win.yt && win.yt.config_, win.ytcfg && win.ytcfg.data_]) {
    if (!cfg || typeof cfg !== 'object') continue;
    if (!cfg.EXPERIMENT_FLAGS) cfg.EXPERIMENT_FLAGS = {};
    lockFlags(cfg.EXPERIMENT_FLAGS, rescan);
  }
  const y = win.ytcfg;
  if (y && typeof y.set === 'function' && !y.set.__ytc) {
    const orig = y.set;
    y.set = function (...args: any[]) {
      if (args.length > 1 && args[0] === 'EXPERIMENT_FLAGS' && args[1] && typeof args[1] === 'object') {
        lockFlags(args[1], true);
      } else if (args[0] && typeof args[0] === 'object' && args[0].EXPERIMENT_FLAGS) {
        lockFlags(args[0].EXPERIMENT_FLAGS, true);
      }
      const result = orig.apply(this, args);
      patchConfig(true);
      return result;
    };
    y.set.__ytc = true;
  }
}

function trapProperty(obj: any, prop: string, onSet: (val: any) => void): void {
  if (!obj || prop in obj) return;
  let current: any;
  try {
    Object.defineProperty(obj, prop, {
      configurable: true,
      enumerable: true,
      get: () => current,
      set(val: any) {
        current = val;
        onSet(val);
      },
    });
  } catch {
    /* non-configurable, skip */
  }
}

export function initFlags(enabled: boolean): void {
  if (!enabled) return;
  const win = window as any;
  patchConfig();
  trapProperty(win, 'ytcfg', () => patchConfig(true));
  if (win.yt && typeof win.yt === 'object' && !('config_' in win.yt)) {
    trapProperty(win.yt, 'config_', () => patchConfig(true));
  } else {
    trapProperty(win, 'yt', (ytVal) => {
      if (ytVal && typeof ytVal === 'object') {
        if ('config_' in ytVal) patchConfig(true);
        else trapProperty(ytVal, 'config_', () => patchConfig(true));
      }
    });
  }
  const flagObserver = new MutationObserver(() => patchConfig());
  flagObserver.observe(document, { childList: true, subtree: true });
  window.addEventListener('DOMContentLoaded', () => {
    patchConfig(true);
    setTimeout(() => flagObserver.disconnect(), 3000);
  });
  for (const ev of ['yt-navigate-start', 'yt-navigate-finish', 'yt-page-data-updated']) {
    window.addEventListener(ev, () => patchConfig(true), true);
  }
}
