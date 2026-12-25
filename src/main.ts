import { initFlags } from './core/flags';
import { startRuntime } from './core/runtime';
import { state } from './core/settings';
import themeCss from './styles/theme.css?inline';
import { showBootSplash } from './ui/splash';

/*
 * ReTube userscript
 * Modular entry point.
 */

function injectThemeCss(css: string): void {
  const attach = (): boolean => {
    const host = document.head || document.documentElement;
    if (!host) return false;
    let style = document.getElementById('ytc-style') as HTMLStyleElement | null;
    if (!style) {
      style = document.createElement('style');
      style.id = 'ytc-style';
    }
    if (style.textContent !== css) style.textContent = css;
    if (!style.isConnected) host.appendChild(style);
    return true;
  };

  if (attach()) return;
  const mo = new MutationObserver(() => {
    if (attach()) mo.disconnect();
  });
  mo.observe(document, { childList: true });
}

injectThemeCss(themeCss);
initFlags(state.S.classicLayout);
showBootSplash();

if (document.body) {
  startRuntime();
} else {
  document.addEventListener('DOMContentLoaded', startRuntime, { once: true });
}
