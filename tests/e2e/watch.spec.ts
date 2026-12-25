import { expect, test } from '@playwright/test';
import { userscriptInitScript } from '../support/userscript.ts';

const WATCH_WITH_SIDERAIL_ONLY = `<!doctype html><html><body><ytd-app>
<ytd-page-manager id="page-manager">
<ytd-watch-flexy>
  <div id="columns">
    <div id="primary"><div id="primary-inner"><div id="below">
      <ytd-watch-metadata><div id="title"><h1>Demo Video</h1></div></ytd-watch-metadata>
      <div id="extra-block" style="height:80px">Extra panel</div>
      <ytd-comments id="comments">
        <ytd-comments-header-renderer><span id="count"><span class="count-text">1.2K Comments</span></span></ytd-comments-header-renderer>
      </ytd-comments>
    </div></div></div>
    <div class="ytSideRailViewModelHost" style="width:320px;height:200px">Side rail description</div>
  </div>
</ytd-watch-flexy>
</ytd-page-manager></ytd-app></body></html>`;

const WATCH_WITH_INLINE_DESC = `<!doctype html><html><body><ytd-app>
<ytd-page-manager id="page-manager">
<ytd-watch-flexy>
  <div id="columns">
    <div id="primary"><div id="primary-inner">
      <div id="efyt-control-bar" style="position:relative;height:36px;margin-bottom:-20px">Enhancer bar</div>
      <div id="below">
        <ytd-watch-metadata style="display:block"><div id="title"><h1>Demo Video</h1></div>
          <div id="description" style="height:60px">Video description text</div>
        </ytd-watch-metadata>
        <div id="extra-block" style="height:80px">Extra panel</div>
        <ytd-comments id="comments">
          <ytd-comments-header-renderer><span id="count"><span class="count-text">1.2K Comments</span></span></ytd-comments-header-renderer>
        </ytd-comments>
      </div>
    </div></div>
    <div class="ytSideRailViewModelHost" style="width:320px;height:200px">Side rail description</div>
  </div>
</ytd-watch-flexy>
</ytd-page-manager></ytd-app></body></html>`;

test('side rail stays visible when inline description is missing', async ({ page }) => {
  await page.route('https://www.youtube.com/**', (r) =>
    r.fulfill({ contentType: 'text/html; charset=utf-8', body: WATCH_WITH_SIDERAIL_ONLY }),
  );
  await page.addInitScript(userscriptInitScript());
  await page.goto('https://www.youtube.com/watch?v=demo');
  await page.waitForTimeout(700);

  await expect(page.locator('.ytSideRailViewModelHost')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.classList.contains('ytc-hide-siderail'))).toBe(
    false,
  );
});

test('side rail hides when inline description is visible, and comment count keeps K suffix', async ({
  page,
}) => {
  await page.route('https://www.youtube.com/**', (r) =>
    r.fulfill({ contentType: 'text/html; charset=utf-8', body: WATCH_WITH_INLINE_DESC }),
  );
  await page.addInitScript(userscriptInitScript());
  await page.goto('https://www.youtube.com/watch?v=demo');
  await page.waitForTimeout(700);

  await expect(page.locator('.ytSideRailViewModelHost')).toBeHidden();
  await expect(page.locator('.ytc-nav-count')).toHaveText('1.2K');
  await expect(page.locator('.ytc-ext-spacer')).toHaveCount(1);
  await expect(page.locator('#extra-block')).toHaveAttribute('data-ytc-sec-card', '');

  // Switching cardLayout to none clears data-ytc-sec-card
  await page.keyboard.press('Control+KeyK');
  await page.keyboard.type('Preset: Performance');
  await page.keyboard.press('Enter');
  await expect(page.locator('#extra-block')).not.toHaveAttribute('data-ytc-sec-card', '');
});

test('document-start trap locks 2026 side-rail flags synchronously inside inline ytcfg.set', async ({
  page,
}) => {
  const html = `<!doctype html><html><head>
    <script>
      var ytcfg={d:function(){return window.yt&&yt.config_||ytcfg.data_||(ytcfg.data_={})},get:function(k,o){return k in ytcfg.d()?ytcfg.d()[k]:o},set:function(){var a=arguments;if(a.length>1)ytcfg.d()[a[0]]=a[1];else{var k;for(k in a[0])ytcfg.d()[k]=a[0][k]}}};
      window.ytcfg.set('EMERGENCY_BASE_URL', '/err');
    </script>
    <script>
      ytcfg.set({
        EXPERIMENT_FLAGS: {
          enable_web_side_rail: true,
          web_side_rail_persistent_panels: true,
          web_side_rail_hide_below_player_description: true,
          web_side_rail_future_exp: true,
          web_enable_top_right_watch_metadata: true,
          unrelated_flag: true
        }
      });
      window.__flagSnapshot = { ...ytcfg.get('EXPERIMENT_FLAGS') };
    </script>
  </head><body><ytd-app><ytd-page-manager id="page-manager"></ytd-page-manager></ytd-app></body></html>`;

  await page.route('https://www.youtube.com/**', (r) =>
    r.fulfill({ contentType: 'text/html; charset=utf-8', body: html }),
  );
  await page.addInitScript(userscriptInitScript());
  await page.goto('https://www.youtube.com/watch?v=demo');

  const snapshot = await page.evaluate(() => (window as any).__flagSnapshot);
  expect(snapshot.enable_web_side_rail).toBe(false);
  expect(snapshot.web_side_rail_persistent_panels).toBe(false);
  expect(snapshot.web_side_rail_hide_below_player_description).toBe(false);
  expect(snapshot.web_side_rail_future_exp).toBe(false);
  expect(snapshot.web_enable_top_right_watch_metadata).toBe(false);
  expect(snapshot.unrelated_flag).toBe(true);
});

test('boot splash stays until watch metadata hydrates, then dismisses and respects bootSplash setting', async ({
  page,
}) => {
  const skeletonHtml = `<!doctype html><html><body><ytd-app><ytd-page-manager id="page-manager">
    <ytd-watch-flexy><div id="columns"><div id="primary"><div id="primary-inner"><div id="below">
      <ytd-watch-metadata style="display:block"><div id="title"><h1></h1></div></ytd-watch-metadata>
    </div></div></div></div></ytd-watch-flexy>
  </ytd-page-manager></ytd-app></body></html>`;

  await page.route('https://www.youtube.com/**', (r) =>
    r.fulfill({ contentType: 'text/html; charset=utf-8', body: skeletonHtml }),
  );
  await page.addInitScript(userscriptInitScript());
  await page.goto('https://www.youtube.com/watch?v=demo');

  await expect(page.locator('.ytc-splash')).toBeVisible();

  await page.evaluate(() => {
    const meta = document.querySelector('ytd-watch-metadata') as HTMLElement;
    const h1 = meta.querySelector('h1') as HTMLElement;
    h1.textContent = 'Demo Video';
    const desc = document.createElement('div');
    desc.id = 'description';
    desc.style.height = '60px';
    desc.textContent = 'Desc';
    meta.appendChild(desc);
  });

  await expect(page.locator('.ytc-splash')).toHaveCount(0);

  await page.evaluate(() => {
    localStorage.setItem('ytc:settings:v2', JSON.stringify({ bootSplash: false }));
  });
  await page.reload();
  await expect(page.locator('.ytc-splash')).toHaveCount(0);
});

test('fullWidth removes empty side margins on the watch page and can be turned off', async ({ page }) => {
  const html = `<!doctype html><html><body style="margin:0"><ytd-app><ytd-page-manager id="page-manager">
    <ytd-watch-flexy>
      <div id="columns" style="display:flex;max-width:1400px;margin:0 auto">
        <div id="primary"><div id="primary-inner"><div id="player-container-outer" style="height:400px"></div></div></div>
        <div id="secondary" style="width:402px"></div>
      </div>
    </ytd-watch-flexy>
  </ytd-page-manager></ytd-app></body></html>`;

  await page.setViewportSize({ width: 1920, height: 1000 });
  await page.route('https://www.youtube.com/**', (r) =>
    r.fulfill({ contentType: 'text/html; charset=utf-8', body: html }),
  );
  await page.addInitScript(userscriptInitScript());
  await page.goto('https://www.youtube.com/watch?v=demo');
  await page.waitForTimeout(300);

  const onState = await page.evaluate(() => {
    const cols = document.querySelector('#columns') as HTMLElement;
    const cs = getComputedStyle(cols);
    return {
      hasClass: document.documentElement.classList.contains('ytc-full-width'),
      width: Math.round(cols.getBoundingClientRect().width),
      padLeft: cs.paddingLeft,
      padRight: cs.paddingRight,
    };
  });
  expect(onState.hasClass).toBe(true);
  expect(onState.width).toBe(1920);
  expect(onState.padLeft).toBe('12px');
  expect(onState.padRight).toBe('12px');

  await page.evaluate(() => {
    localStorage.setItem('ytc:settings:v2', JSON.stringify({ fullWidth: false }));
  });
  await page.reload();
  await page.waitForTimeout(300);

  const offState = await page.evaluate(() => {
    const cols = document.querySelector('#columns') as HTMLElement;
    return {
      hasClass: document.documentElement.classList.contains('ytc-full-width'),
      maxWidth: getComputedStyle(cols).maxWidth,
    };
  });
  expect(offState.hasClass).toBe(false);
  expect(offState.maxWidth).toBe('1400px');
});

test('Enhancer top mini-player shifts below masthead when extToolbarSpace is enabled', async ({ page }) => {
  const html = `<!doctype html><html><body class="efyt-mini-player _top-right">
    <ytd-app><ytd-page-manager id="page-manager">
      <div id="movie_player" style="position:fixed;top:16px;right:16px;width:320px;height:180px"></div>
      <button id="efyt-close-mini-player" style="position:fixed;top:8px;right:8px"></button>
    </ytd-page-manager></ytd-app>
  </body></html>`;

  await page.route('https://www.youtube.com/**', (r) =>
    r.fulfill({ contentType: 'text/html; charset=utf-8', body: html }),
  );
  await page.addInitScript(userscriptInitScript());
  await page.goto('https://www.youtube.com/watch?v=demo');
  await page.waitForTimeout(300);

  await expect(page.locator('#movie_player')).toHaveCSS('top', '76px');
  await expect(page.locator('#efyt-close-mini-player')).toHaveCSS('top', '68px');

  await page.evaluate(() => {
    localStorage.setItem('ytc:settings:v2', JSON.stringify({ cardLayout: 'none' }));
  });
  await page.reload();
  await page.waitForTimeout(300);

  await expect(page.locator('#movie_player')).toHaveCSS('top', '68px');
  await expect(page.locator('#efyt-close-mini-player')).toHaveCSS('top', '60px');
});

test('winter effects add garland on masthead and turn off under Performance preset', async ({ page }) => {
  const html = `<!doctype html><html><body>
    <ytd-app><ytd-masthead></ytd-masthead><ytd-page-manager id="page-manager"></ytd-page-manager></ytd-app>
  </body></html>`;

  await page.route('https://www.youtube.com/**', (r) =>
    r.fulfill({ contentType: 'text/html; charset=utf-8', body: html }),
  );
  await page.addInitScript(() => {
    localStorage.setItem('ytc:settings:v2', JSON.stringify({ winterEffects: 'on' }));
  });
  await page.addInitScript(userscriptInitScript());
  await page.goto('https://www.youtube.com/watch?v=demo');
  await page.waitForTimeout(400);

  await expect(page.locator('html')).toHaveClass(/ytc-winter/);
  await expect(page.locator('.ytc-winter-garland')).toBeVisible();
  await expect(page.locator('.ytc-winter-snow')).toBeHidden();

  await page.keyboard.press('Alt+Shift+KeyY');
  await page.waitForTimeout(200);
  await page.locator('.ytc-head [data-value="performance"]').click();
  await page.waitForTimeout(200);

  await expect(page.locator('html')).not.toHaveClass(/ytc-winter/);
  await expect(page.locator('.ytc-winter-garland')).toHaveCount(0);
});
