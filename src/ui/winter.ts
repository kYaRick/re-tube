import { h } from '../core/dom';
import { state } from '../core/settings';
import { isWinterActive } from '../core/util';

const NS = 'http://www.w3.org/2000/svg';
const BULB_COLORS = ['#7dd3fc', '#fde047', '#fb7185', '#6ee7b7', '#c4b5fd'];
const BULB_COUNT = 24;

let garlandEl: HTMLElement | null = null;
let snowEl: HTMLElement | null = null;

function buildGarland(): HTMLElement {
  const wrap = h('div', { class: 'ytc-winter-garland', 'aria-hidden': 'true' });

  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 1200 22');
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.setAttribute('class', 'ytc-winter-wire');

  const path = document.createElementNS(NS, 'path');
  path.setAttribute(
    'd',
    'M0 2 Q100 18 200 2 Q300 18 400 2 Q500 18 600 2 Q700 18 800 2 Q900 18 1000 2 Q1100 18 1200 2',
  );
  path.setAttribute('fill', 'none');
  path.setAttribute('stroke', 'currentColor');
  path.setAttribute('stroke-width', '1.2');
  svg.append(path);
  wrap.append(svg);

  for (let i = 0; i < BULB_COUNT; i++) {
    const pct = 2 + (i / (BULB_COUNT - 1)) * 96;
    // Follow the 6 catenary arcs (200 units per arc in 1200 viewBox)
    const x = (pct / 100) * 1200;
    const t = (x % 200) / 200;
    const y = 2 + 4 * t * (1 - t) * 10;
    const bulb = h('span', { class: 'ytc-winter-bulb' });
    bulb.style.left = `${pct.toFixed(2)}%`;
    bulb.style.top = `${y.toFixed(1)}px`;
    bulb.style.setProperty('--ytc-bulb', BULB_COLORS[i % BULB_COLORS.length] || '#7dd3fc');
    bulb.style.animationDelay = `${((i * 0.37) % 2.8).toFixed(2)}s`;
    wrap.append(bulb);
  }

  return wrap;
}

export function syncWinterEffects(): void {
  const active = isWinterActive(state.S.winterEffects);

  const masthead = document.querySelector('ytd-masthead');
  if (active && state.S.winterGarland && masthead) {
    if (!garlandEl || !garlandEl.isConnected) {
      garlandEl = buildGarland();
      masthead.append(garlandEl);
    }
  } else {
    garlandEl?.remove();
    garlandEl = null;
  }

  if (active && state.S.winterSnowfall && document.body) {
    if (!snowEl || !snowEl.isConnected) {
      snowEl = h('div', { class: 'ytc-winter-snow', 'aria-hidden': 'true' });
      document.body.append(snowEl);
    }
  } else {
    snowEl?.remove();
    snowEl = null;
  }
}
