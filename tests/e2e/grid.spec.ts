import { expect, test } from '@playwright/test';
import { userscriptInitScript } from '../support/userscript.ts';

// Home-like markup: a content-sized two-column container around a row-based rich grid
const item =
  '<ytd-rich-item-renderer rendered-from-rich-grid style="display:block;width:calc(100% / var(--ytd-rich-grid-items-per-row) - var(--ytd-rich-grid-item-margin, 16px) - .01px);height:200px"></ytd-rich-item-renderer>';
const rows = Array.from(
  { length: 4 },
  () => `<ytd-rich-grid-row><div id="contents">${item.repeat(3)}</div></ytd-rich-grid-row>`,
).join('');
const PAGE = `<!doctype html><html><head><style>
body { margin: 0 }
ytd-page-manager { display: block; margin-left: 240px }
ytd-browse { display: block }
ytd-two-column-browse-results-renderer { display: inline-block }
ytd-rich-grid-renderer { display: block; padding: 0 24px }
ytd-rich-grid-renderer > #contents { display: flex; flex-wrap: wrap }
</style></head><body><ytd-app><ytd-page-manager><ytd-browse page-subtype="home">
<ytd-two-column-browse-results-renderer><ytd-rich-grid-renderer><div id="contents">${rows}</div>
</ytd-rich-grid-renderer></ytd-two-column-browse-results-renderer></ytd-browse></ytd-page-manager></ytd-app></body></html>`;

test('home grid fits the window and does not grow itself', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1000 });
  await page.route('https://www.youtube.com/**', (r) => r.fulfill({ contentType: 'text/html', body: PAGE }));
  await page.addInitScript(userscriptInitScript());
  await page.goto('https://www.youtube.com/');
  await page.waitForTimeout(1500);
  const r = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
    perRow: getComputedStyle(document.querySelector('ytd-rich-grid-renderer') as Element).getPropertyValue(
      '--ytd-rich-grid-items-per-row',
    ),
  }));
  expect(r.scrollWidth).toBeLessThanOrEqual(r.innerWidth);
  // Collapsible guide reclaims 240px: (1920 - 2 * 24 + 24) / (230 + 24) -> 7 columns
  expect(r.perRow.trim()).toBe('7');
});

test('watched badge shows a check mark', async ({ page }) => {
  const html = `<!doctype html><html><body><ytd-app><ytd-browse>
<ytd-rich-item-renderer><yt-thumbnail-view-model style="display:block;width:300px;height:170px"></yt-thumbnail-view-model>
<ytd-thumbnail-overlay-resume-playback-renderer><div id="progress" style="width:100%"></div></ytd-thumbnail-overlay-resume-playback-renderer>
</ytd-rich-item-renderer></ytd-browse></ytd-app></body></html>`;
  await page.route('https://www.youtube.com/**', (r) => r.fulfill({ contentType: 'text/html', body: html }));
  await page.addInitScript(userscriptInitScript());
  await page.goto('https://www.youtube.com/');
  await page.waitForTimeout(1000);
  const content = await page.evaluate(() => {
    const t = document.querySelector('[data-ytc-watched="full"] yt-thumbnail-view-model');
    return t ? getComputedStyle(t, '::before').content : null;
  });
  expect(content).toBe('"✓ Watched"'); // the space after a CSS escape is part of the escape
});

test('collapsible sidebar tab toggles drawer and persists vertical drag position', async ({ page }) => {
  const html = `<!doctype html><html><head><style>
    #contentContainer { position: absolute; top: -120px; bottom: -120px; left: 0; width: 256px; padding: 120px 0; }
    #guide-wrapper { position: absolute; inset: 0; }
    #guide-content { display: flex; flex-direction: column; }
    #guide-inner-content { flex: 1; flex-basis: 1e-9px; overflow: hidden; }
  </style></head><body><ytd-app>
    <ytd-masthead><div id="guide-button"><button></button></div></ytd-masthead>
    <tp-yt-app-drawer id="guide">
      <div id="contentContainer">
        <div id="guide-wrapper">
          <div id="guide-spacer"></div>
          <div id="guide-content">
            <div id="guide-inner-content">
              <ytd-guide-renderer>
                <div id="sections">
                  <ytd-guide-section-renderer style="display:block;height:140px"><ytd-guide-entry-renderer>Home</ytd-guide-entry-renderer></ytd-guide-section-renderer>
                </div>
              </ytd-guide-renderer>
            </div>
          </div>
        </div>
      </div>
    </tp-yt-app-drawer>
    <ytd-page-manager id="page-manager"></ytd-page-manager>
  </ytd-app></body></html>`;
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.route('https://www.youtube.com/**', (r) => r.fulfill({ contentType: 'text/html', body: html }));
  await page.addInitScript(userscriptInitScript());
  await page.goto('https://www.youtube.com/');
  await page.waitForTimeout(400);

  const tab = page.locator('.ytc-guide-tab');
  await expect(tab).toBeVisible();
  await expect(page.locator('html')).not.toHaveClass(/ytc-guide-open/);

  await tab.click();
  await expect(page.locator('html')).toHaveClass(/ytc-guide-open/);
  for (const sel of ['#guide-content', '#guide-inner-content', 'ytd-guide-renderer']) {
    const box = await page.locator(sel).boundingBox();
    expect(box).not.toBeNull();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.y).toBeGreaterThanOrEqual(60);
    expect(box!.width).toBeGreaterThanOrEqual(200);
    expect(box!.height).toBeGreaterThanOrEqual(100);
  }

  await tab.click();
  await expect(page.locator('html')).not.toHaveClass(/ytc-guide-open/);

  const box = await tab.boundingBox();
  expect(box).not.toBeNull();
  if (box) {
    const cx = box.x + box.width / 2;
    const cy = box.y + box.height / 2;
    await page.mouse.move(cx, cy);
    await page.mouse.down();
    await page.mouse.move(cx, cy - 120, { steps: 6 });
    await page.mouse.up();
  }
  const saved = await page.evaluate(() => localStorage.getItem('ytc:guide-tab-y'));
  expect(saved).not.toBeNull();

  await page.goto('https://www.youtube.com/watch?v=demo');
  await page.waitForTimeout(300);
  await expect(page.locator('.ytc-guide-tab')).toBeVisible();
  await expect(page.locator('ytd-masthead #guide-button')).toBeHidden();
});
