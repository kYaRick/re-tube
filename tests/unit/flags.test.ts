import { afterEach, describe, expect, it } from 'vitest';
import { initFlags, lockFlags } from '../../src/core/flags';
import { state } from '../../src/core/settings';

describe('lockFlags', () => {
  const origAmbientMode = state.S.ambientMode;

  afterEach(() => {
    state.S.ambientMode = origAmbientMode;
  });

  it('locks 2026 side-rail and watch metadata flags to false and ignores overwrites', () => {
    const flags: Record<string, unknown> = {
      web_side_rail_persistent_panels: true,
      web_side_rail_hide_below_player_description: true,
      web_enable_top_right_watch_metadata: true,
      kevlar_watch_grid: true,
    };
    lockFlags(flags);

    expect(flags.web_side_rail_persistent_panels).toBe(false);
    expect(flags.web_side_rail_hide_below_player_description).toBe(false);
    expect(flags.web_enable_top_right_watch_metadata).toBe(false);
    expect(flags.kevlar_watch_grid).toBe(false);

    flags.web_side_rail_persistent_panels = true;
    flags.kevlar_watch_grid = true;
    expect(flags.web_side_rail_persistent_panels).toBe(false);
    expect(flags.kevlar_watch_grid).toBe(false);
  });

  it('dynamically locks unknown boolean web_side_rail flags while preserving non-booleans and unrelated flags', () => {
    const flags: Record<string, unknown> = {
      web_side_rail_future_flag: true,
      web_side_rail_width: 320,
      unrelated_flag: true,
    };
    lockFlags(flags);

    expect(flags.web_side_rail_future_flag).toBe(false);
    expect(flags.web_side_rail_width).toBe(320);
    expect(flags.unrelated_flag).toBe(true);
  });

  it('respects state.S.ambientMode for kevlar_watch_cinematics', () => {
    state.S.ambientMode = true;
    const ambientOn: Record<string, unknown> = { kevlar_watch_cinematics: true };
    lockFlags(ambientOn);
    expect(ambientOn.kevlar_watch_cinematics).toBe(true);

    state.S.ambientMode = false;
    const ambientOff: Record<string, unknown> = { kevlar_watch_cinematics: true };
    lockFlags(ambientOff);
    expect(ambientOff.kevlar_watch_cinematics).toBe(false);
  });
});

describe('initFlags', () => {
  afterEach(() => {
    delete (window as any).ytcfg;
    delete (window as any).yt;
  });

  it('synchronously intercepts window.ytcfg assignment and ytcfg.set calls', () => {
    delete (window as any).ytcfg;
    delete (window as any).yt;

    initFlags(true);

    const win = window as any;
    const ytcfg: any = {
      d() {
        if (win.yt && win.yt.config_) return win.yt.config_;
        if (!ytcfg.data_) ytcfg.data_ = {};
        return ytcfg.data_;
      },
      get(k: string, o?: unknown) {
        return k in ytcfg.d() ? ytcfg.d()[k] : o;
      },
      set(...args: any[]) {
        if (args.length > 1) {
          ytcfg.d()[args[0]] = args[1];
        } else {
          for (const k in args[0]) ytcfg.d()[k] = args[0][k];
        }
      },
    };
    win.ytcfg = ytcfg;
    win.ytcfg.set('EMERGENCY_BASE_URL', '/err');
    win.ytcfg.set({
      EXPERIMENT_FLAGS: {
        enable_web_side_rail: true,
        web_side_rail_persistent_panels: true,
        web_side_rail_hide_below_player_description: true,
        web_side_rail_future_x: true,
        keep_me: true,
      },
    });

    const ef = win.ytcfg.get('EXPERIMENT_FLAGS');
    expect(ef.enable_web_side_rail).toBe(false);
    expect(ef.web_side_rail_persistent_panels).toBe(false);
    expect(ef.web_side_rail_hide_below_player_description).toBe(false);
    expect(ef.web_side_rail_future_x).toBe(false);
    expect(ef.keep_me).toBe(true);
  });
});
